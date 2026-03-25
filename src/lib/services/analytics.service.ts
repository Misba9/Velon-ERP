import type { SupabaseClient } from "@supabase/supabase-js";

export type AnalyticsRange = "today" | "last7" | "last30";

export type DashboardStats = {
  totalSales: number;
  todayRevenue: number;
  totalOrders: number;
  lowStockCount: number;
  expiringSoonCount: number;
};

export type SalesPoint = {
  date: string;
  label: string;
  revenue: number;
};

export type TopProduct = {
  name: string;
  revenue: number;
  units: number;
};

export type CategorySlice = {
  name: string;
  value: number;
};

export type AnalyticsBundle = {
  range: AnalyticsRange;
  stats: DashboardStats;
  salesChart: SalesPoint[];
  topProducts: TopProduct[];
  categoryDistribution: CategorySlice[];
};

function utcDateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function addDaysUtc(d: Date, n: number): Date {
  const x = new Date(d);
  x.setUTCDate(x.getUTCDate() + n);
  return x;
}

export function parseAnalyticsRange(raw: string | null): AnalyticsRange {
  if (raw === "today" || raw === "last7" || raw === "last30") return raw;
  return "last7";
}

/** Inclusive UTC bounds for filter presets. */
export function getRangeBounds(range: AnalyticsRange): { start: Date; end: Date } {
  const end = new Date();
  end.setUTCHours(23, 59, 59, 999);
  const start = new Date();
  if (range === "today") {
    start.setUTCHours(0, 0, 0, 0);
    return { start, end };
  }
  const days = range === "last7" ? 7 : 30;
  start.setUTCDate(start.getUTCDate() - (days - 1));
  start.setUTCHours(0, 0, 0, 0);
  return { start, end };
}

function todayUtcBounds(): { start: Date; end: Date } {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  const end = new Date();
  end.setUTCHours(23, 59, 59, 999);
  return { start, end };
}

async function loadInventoryAlerts(
  supabase: SupabaseClient,
  businessId: string
): Promise<{ lowStockCount: number; expiringSoonCount: number }> {
  const { data: productRows } = await supabase
    .from("products")
    .select("id")
    .eq("business_id", businessId);

  const productIds = (productRows ?? []).map((p) => p.id as string);
  if (productIds.length === 0) {
    return { lowStockCount: 0, expiringSoonCount: 0 };
  }

  const { data: batches } = await supabase
    .from("inventory_batches")
    .select("quantity, reorder_point, expiry_date")
    .in("product_id", productIds);

  const now = new Date();
  now.setUTCHours(0, 0, 0, 0);
  const alertHorizon = addDaysUtc(now, 90);

  let lowStockCount = 0;
  let expiringSoonCount = 0;

  for (const b of batches ?? []) {
    const qty = Number(b.quantity);
    const rp = Number(b.reorder_point ?? 10);
    if (qty > 0 && qty <= rp) lowStockCount += 1;

    const exp = b.expiry_date as string | null;
    if (exp) {
      const expD = new Date(`${exp}T12:00:00Z`);
      if (expD <= alertHorizon) expiringSoonCount += 1;
    }
  }

  return { lowStockCount, expiringSoonCount };
}

function buildSalesChartFromInvoices(
  range: AnalyticsRange,
  invoices: { total: unknown; created_at: string }[]
): SalesPoint[] {
  if (range === "today") {
    const buckets = Array.from({ length: 24 }, (_, h) => ({
      date: `hour-${h}`,
      label: `${String(h).padStart(2, "0")}:00`,
      revenue: 0,
    }));
    for (const inv of invoices) {
      const d = new Date(inv.created_at);
      const h = d.getUTCHours();
      buckets[h].revenue += Number(inv.total);
    }
    return buckets;
  }

  const { start } = getRangeBounds(range);
  const days = range === "last7" ? 7 : 30;
  const revenueByDay = new Map<string, number>();
  for (const inv of invoices) {
    const key = utcDateKey(new Date(inv.created_at));
    revenueByDay.set(key, (revenueByDay.get(key) ?? 0) + Number(inv.total));
  }

  const points: SalesPoint[] = [];
  for (let i = 0; i < days; i++) {
    const d = addDaysUtc(start, i);
    const key = utcDateKey(d);
    const label = d.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
    points.push({
      date: key,
      label,
      revenue: revenueByDay.get(key) ?? 0,
    });
  }
  return points;
}

export async function getDashboardStats(
  supabase: SupabaseClient,
  businessId: string,
  range: AnalyticsRange
): Promise<DashboardStats> {
  const b = await loadAnalyticsBundle(supabase, businessId, range);
  return b.stats;
}

export async function getSalesChartData(
  supabase: SupabaseClient,
  businessId: string,
  range: AnalyticsRange
): Promise<SalesPoint[]> {
  const b = await loadAnalyticsBundle(supabase, businessId, range);
  return b.salesChart;
}

export async function getTopProducts(
  supabase: SupabaseClient,
  businessId: string,
  range: AnalyticsRange,
  limit = 8
): Promise<TopProduct[]> {
  const b = await loadAnalyticsBundle(supabase, businessId, range);
  return b.topProducts.slice(0, limit);
}

export async function loadAnalyticsBundle(
  supabase: SupabaseClient,
  businessId: string,
  range: AnalyticsRange
): Promise<AnalyticsBundle> {
  const empty: AnalyticsBundle = {
    range,
    stats: {
      totalSales: 0,
      todayRevenue: 0,
      totalOrders: 0,
      lowStockCount: 0,
      expiringSoonCount: 0,
    },
    salesChart: [],
    topProducts: [],
    categoryDistribution: [],
  };

  const { start, end } = getRangeBounds(range);
  const { start: tStart, end: tEnd } = todayUtcBounds();

  const [{ data: rangeInvoices, error: invErr }, { data: todayInvoices }, invAlerts] =
    await Promise.all([
      supabase
        .from("invoices")
        .select("id, total, created_at")
        .eq("business_id", businessId)
        .eq("status", "posted")
        .gte("created_at", start.toISOString())
        .lte("created_at", end.toISOString()),
      supabase
        .from("invoices")
        .select("total")
        .eq("business_id", businessId)
        .eq("status", "posted")
        .gte("created_at", tStart.toISOString())
        .lte("created_at", tEnd.toISOString()),
      loadInventoryAlerts(supabase, businessId),
    ]);

  if (invErr) {
    return { ...empty, stats: { ...empty.stats, ...invAlerts } };
  }

  const invoices = (rangeInvoices ?? []) as {
    id: string;
    total: unknown;
    created_at: string;
  }[];

  let totalSales = 0;
  for (const inv of invoices) {
    totalSales += Number(inv.total);
  }

  let todayRevenue = 0;
  for (const inv of todayInvoices ?? []) {
    todayRevenue += Number(inv.total);
  }

  const totalOrders = invoices.length;
  const salesChart = buildSalesChartFromInvoices(range, invoices);

  const invoiceIds = invoices.map((i) => i.id);
  let topProducts: TopProduct[] = [];
  const categoryMap = new Map<string, number>();

  if (invoiceIds.length > 0) {
    const { data: lines } = await supabase
      .from("invoice_items")
      .select("product_id, quantity, price")
      .in("invoice_id", invoiceIds);

    const agg = new Map<string, { revenue: number; units: number }>();
    for (const row of lines ?? []) {
      const pid = row.product_id as string;
      const q = Number(row.quantity);
      const p = Number(row.price);
      const prev = agg.get(pid) ?? { revenue: 0, units: 0 };
      prev.revenue += q * p;
      prev.units += q;
      agg.set(pid, prev);
    }

    const pids = Array.from(agg.keys());
    if (pids.length > 0) {
      const { data: products } = await supabase
        .from("products")
        .select("id, name, schedule_type")
        .in("id", pids);

      const names = new Map<string, string>();
      const scheduleByProduct = new Map<string, string | null>();
      for (const p of products ?? []) {
        names.set(p.id as string, p.name as string);
        scheduleByProduct.set(p.id as string, (p.schedule_type as string | null) ?? null);
      }

      topProducts = Array.from(agg.entries())
        .map(([id, v]) => ({
          name: names.get(id) ?? "Unknown",
          revenue: v.revenue,
          units: v.units,
        }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 8);

      agg.forEach((v, pid) => {
        const st = scheduleByProduct.get(pid);
        const label = st?.trim() ? st.trim() : "Unassigned";
        categoryMap.set(label, (categoryMap.get(label) ?? 0) + v.revenue);
      });
    }
  }

  const categoryDistribution: CategorySlice[] = Array.from(categoryMap.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  return {
    range,
    stats: {
      totalSales,
      todayRevenue,
      totalOrders,
      lowStockCount: invAlerts.lowStockCount,
      expiringSoonCount: invAlerts.expiringSoonCount,
    },
    salesChart,
    topProducts,
    categoryDistribution,
  };
}
