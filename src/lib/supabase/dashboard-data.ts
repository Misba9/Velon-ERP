import type { SupabaseClient } from "@supabase/supabase-js";

export type SalesPoint = {
  date: string;
  label: string;
  revenue: number;
};

export type TopMedicine = {
  name: string;
  revenue: number;
  units: number;
};

export type DashboardMetrics = {
  totalSalesRevenue: number;
  todayRevenue: number;
  lowStockCount: number;
  expiryAlertCount: number;
  salesOverTime: SalesPoint[];
  topMedicines: TopMedicine[];
};

function utcDateKey(d: Date) {
  return d.toISOString().slice(0, 10);
}

function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setUTCDate(x.getUTCDate() + n);
  return x;
}

export async function loadDashboardMetrics(
  supabase: SupabaseClient,
  businessId: string | null
): Promise<DashboardMetrics> {
  const empty: DashboardMetrics = {
    totalSalesRevenue: 0,
    todayRevenue: 0,
    lowStockCount: 0,
    expiryAlertCount: 0,
    salesOverTime: [],
    topMedicines: [],
  };

  if (!businessId) return empty;

  const { data: invoices, error: invErr } = await supabase
    .from("invoices")
    .select("id, total, created_at")
    .eq("business_id", businessId)
    .eq("status", "posted");

  if (invErr || !invoices) return empty;

  const todayKey = utcDateKey(new Date());
  let totalSalesRevenue = 0;
  let todayRevenue = 0;
  const revenueByDay = new Map<string, number>();

  for (const inv of invoices) {
    const t = Number(inv.total);
    totalSalesRevenue += t;
    const key = utcDateKey(new Date(inv.created_at as string));
    if (key === todayKey) todayRevenue += t;
    revenueByDay.set(key, (revenueByDay.get(key) ?? 0) + t);
  }

  const end = new Date();
  const start = addDays(end, -29);
  const salesOverTime: SalesPoint[] = [];
  for (let i = 0; i < 30; i++) {
    const d = addDays(start, i);
    const key = utcDateKey(d);
    const label = d.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
    salesOverTime.push({
      date: key,
      label,
      revenue: revenueByDay.get(key) ?? 0,
    });
  }

  const invoiceIds = invoices.map((i) => i.id as string);
  let topMedicines: TopMedicine[] = [];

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
        .select("id, name")
        .in("id", pids);

      const names = new Map(
        (products ?? []).map((p) => [p.id as string, p.name as string])
      );

      topMedicines = Array.from(agg.entries())
        .map(([id, v]) => ({
          name: names.get(id) ?? "Unknown",
          revenue: v.revenue,
          units: v.units,
        }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 8);
    }
  }

  const { data: productRows } = await supabase
    .from("products")
    .select("id")
    .eq("business_id", businessId);

  const productIds = (productRows ?? []).map((p) => p.id as string);
  let lowStockCount = 0;
  let expiryAlertCount = 0;

  if (productIds.length > 0) {
    const { data: batches } = await supabase
      .from("inventory_batches")
      .select("quantity, reorder_point, expiry_date")
      .in("product_id", productIds);

    const now = new Date();
    now.setUTCHours(0, 0, 0, 0);
    const alertHorizon = addDays(now, 90);

    for (const b of batches ?? []) {
      const qty = Number(b.quantity);
      const rp = Number(b.reorder_point ?? 10);
      if (qty > 0 && qty <= rp) lowStockCount += 1;

      const exp = b.expiry_date as string | null;
      if (exp) {
        const expD = new Date(`${exp}T12:00:00Z`);
        if (expD <= alertHorizon) expiryAlertCount += 1;
      }
    }
  }

  return {
    totalSalesRevenue,
    todayRevenue,
    lowStockCount,
    expiryAlertCount,
    salesOverTime,
    topMedicines,
  };
}
