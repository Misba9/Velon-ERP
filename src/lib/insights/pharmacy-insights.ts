import type { SupabaseClient } from "@supabase/supabase-js";
import { daysUntilExpiry } from "@/lib/inventory-utils";

function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setUTCDate(x.getUTCDate() + n);
  return x;
}

export type RestockSuggestion = {
  productId: string;
  productName: string;
  unitsSold30d: number;
  onHand: number;
  reorderHint: number;
  suggestedQty: number;
  rationale: string;
};

export type ExpiryRiskItem = {
  productId: string;
  productName: string;
  batchNo: string;
  expiryDate: string;
  daysLeft: number;
  quantity: number;
  sellingPrice: number;
  suggestedDiscountPct: number;
  message: string;
};

export type PharmacyAiInsights = {
  restock: RestockSuggestion[];
  expiryRisks: ExpiryRiskItem[];
  textInsights: string[];
};

function discountForDaysLeft(days: number): number {
  if (days <= 0) return 30;
  if (days <= 14) return 25;
  if (days <= 30) return 18;
  if (days <= 60) return 12;
  if (days <= 90) return 6;
  return 0;
}

function buildTextInsights(params: {
  thisWeekRevenue: number;
  lastWeekRevenue: number;
  topProductName: string | null;
  topProductUnits: number;
  expiryRiskCount: number;
  restockCount: number;
}): string[] {
  const lines: string[] = [];
  const { thisWeekRevenue, lastWeekRevenue } = params;

  if (lastWeekRevenue > 0) {
    const pct =
      Math.round(
        ((thisWeekRevenue - lastWeekRevenue) / lastWeekRevenue) * 1000
      ) / 10;
    if (pct > 0.5) {
      lines.push(`Sales increased ${pct}% this week vs last week.`);
    } else if (pct < -0.5) {
      lines.push(`Sales decreased ${Math.abs(pct)}% this week vs last week.`);
    } else {
      lines.push("Sales were steady compared to last week.");
    }
  } else if (thisWeekRevenue > 0) {
    lines.push(
      "Sales activity picked up this week with no comparable revenue last week."
    );
  }

  if (params.topProductName && params.topProductUnits > 0) {
    lines.push(
      `${params.topProductName} led unit volume in the last 30 days (${Math.round(params.topProductUnits)} units).`
    );
  }

  if (params.expiryRiskCount > 0) {
    lines.push(
      `${params.expiryRiskCount} batch${params.expiryRiskCount === 1 ? "" : "es"} may need expiry or discount attention in the next 90 days.`
    );
  }

  if (params.restockCount > 0) {
    lines.push(
      `Based on the last 30 days of sales, ${params.restockCount} SKU${params.restockCount === 1 ? "" : "s"} could use a restock plan.`
    );
  }

  if (lines.length === 0) {
    lines.push(
      "Add posted sales and inventory batches to unlock demand and expiry guidance."
    );
  }

  return lines;
}

export async function loadPharmacyAiInsights(
  supabase: SupabaseClient,
  businessId: string
): Promise<PharmacyAiInsights> {
  const now = new Date();
  const start30 = addDays(now, -30);
  const start14 = addDays(now, -14);
  const start7 = addDays(now, -7);

  const { data: products } = await supabase
    .from("products")
    .select("id, name")
    .eq("business_id", businessId);

  const productList = products ?? [];
  const productIds = productList.map((p) => p.id as string);
  const productNames = new Map(
    productList.map((p) => [p.id as string, (p.name as string) ?? "Unknown"])
  );

  if (productIds.length === 0) {
    return {
      restock: [],
      expiryRisks: [],
      textInsights: buildTextInsights({
        thisWeekRevenue: 0,
        lastWeekRevenue: 0,
        topProductName: null,
        topProductUnits: 0,
        expiryRiskCount: 0,
        restockCount: 0,
      }),
    };
  }

  const { data: invoices30 } = await supabase
    .from("invoices")
    .select("id, total, created_at")
    .eq("business_id", businessId)
    .eq("status", "posted")
    .gte("created_at", start30.toISOString());

  const invList = invoices30 ?? [];
  const invoiceIds30 = invList.map((i) => i.id as string);

  const unitsByProduct = new Map<string, number>();
  if (invoiceIds30.length > 0) {
    const { data: lines } = await supabase
      .from("invoice_items")
      .select("product_id, quantity")
      .in("invoice_id", invoiceIds30);

    for (const row of lines ?? []) {
      const pid = row.product_id as string;
      const q = Number(row.quantity);
      unitsByProduct.set(pid, (unitsByProduct.get(pid) ?? 0) + q);
    }
  }

  const { data: batches } = await supabase
    .from("inventory_batches")
    .select(
      "product_id, quantity, reorder_point, expiry_date, batch_no, selling_price"
    )
    .in("product_id", productIds);

  type StockAgg = { onHand: number; maxReorder: number };
  const stockByProduct = new Map<string, StockAgg>();
  const expiryRows: {
    productId: string;
    batchNo: string;
    expiryDate: string;
    qty: number;
    sellingPrice: number;
  }[] = [];

  for (const b of batches ?? []) {
    const pid = b.product_id as string;
    const qty = Number(b.quantity);
    const rp = Number(b.reorder_point ?? 10);
    const prev = stockByProduct.get(pid) ?? { onHand: 0, maxReorder: 0 };
    prev.onHand += qty;
    prev.maxReorder = Math.max(prev.maxReorder, rp);
    stockByProduct.set(pid, prev);

    const exp = b.expiry_date as string | null;
    if (exp && qty > 0) {
      const dLeft = daysUntilExpiry(exp);
      if (dLeft !== null && dLeft <= 90) {
        expiryRows.push({
          productId: pid,
          batchNo: b.batch_no as string,
          expiryDate: exp,
          qty,
          sellingPrice: Number(b.selling_price ?? 0),
        });
      }
    }
  }

  const restock: RestockSuggestion[] = [];

  for (const pid of productIds) {
    const sold = unitsByProduct.get(pid) ?? 0;
    const stock = stockByProduct.get(pid) ?? { onHand: 0, maxReorder: 10 };
    const floor = Math.max(stock.maxReorder * 2, 10);
    let suggestedQty = 0;
    let rationale = "";

    if (sold > 0) {
      const avgDaily = sold / 30;
      const coverDays = 21;
      const target = Math.max(Math.ceil(avgDaily * coverDays), floor);
      suggestedQty = Math.max(0, target - stock.onHand);
      rationale = `~${avgDaily.toFixed(1)} units/day (30d); target ~${coverDays}d cover`;
    } else if (stock.onHand <= 0) {
      suggestedQty = floor;
      rationale = "No on-hand stock — baseline refill from reorder rules";
    } else if (stock.onHand <= stock.maxReorder) {
      suggestedQty = Math.max(0, Math.ceil(stock.maxReorder * 2 - stock.onHand));
      rationale = "On-hand at or below reorder point";
    }

    if (suggestedQty < 1) continue;

    const name = productNames.get(pid) ?? "Unknown";
    restock.push({
      productId: pid,
      productName: name,
      unitsSold30d: sold,
      onHand: stock.onHand,
      reorderHint: stock.maxReorder,
      suggestedQty,
      rationale,
    });
  }

  restock.sort((a, b) => b.suggestedQty - a.suggestedQty);
  const restockTop = restock.slice(0, 10);

  expiryRows.sort((a, b) => daysUntilExpiry(a.expiryDate)! - daysUntilExpiry(b.expiryDate)!);
  const expiryRisks: ExpiryRiskItem[] = expiryRows.slice(0, 12).map((r) => {
    const dLeft = daysUntilExpiry(r.expiryDate) ?? 0;
    const pct = discountForDaysLeft(dLeft);
    const name = productNames.get(r.productId) ?? "Unknown";
    return {
      productId: r.productId,
      productName: name,
      batchNo: r.batchNo,
      expiryDate: r.expiryDate,
      daysLeft: dLeft,
      quantity: r.qty,
      sellingPrice: r.sellingPrice,
      suggestedDiscountPct: pct,
      message:
        dLeft <= 0
          ? "Already expired — consider write-off or clearance."
          : `About ${dLeft} day${dLeft === 1 ? "" : "s"} left; try ~${pct}% off to accelerate movement.`,
    };
  });

  let thisWeekRevenue = 0;
  let lastWeekRevenue = 0;
  for (const inv of invList) {
    const t = Number(inv.total);
    const created = new Date(inv.created_at as string);
    if (created >= start7) thisWeekRevenue += t;
    else if (created >= start14 && created < start7) lastWeekRevenue += t;
  }

  let topProductName: string | null = null;
  let topProductUnits = 0;
  unitsByProduct.forEach((u, pid) => {
    if (u > topProductUnits) {
      topProductUnits = u;
      topProductName = productNames.get(pid) ?? null;
    }
  });

  const textInsights = buildTextInsights({
    thisWeekRevenue,
    lastWeekRevenue,
    topProductName,
    topProductUnits,
    expiryRiskCount: expiryRisks.length,
    restockCount: restockTop.length,
  });

  return {
    restock: restockTop,
    expiryRisks,
    textInsights,
  };
}
