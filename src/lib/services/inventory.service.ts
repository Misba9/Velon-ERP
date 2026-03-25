import type { SupabaseClient } from "@supabase/supabase-js";
import { daysUntilExpiry } from "@/lib/inventory-utils";

export type SaleLine = {
  productId: string;
  quantity: number;
};

export type StockValidationResult = {
  ok: boolean;
  errors: { productId: string; productName?: string; message: string }[];
};

export type LowStockBatch = {
  batchId: string;
  productId: string;
  productName: string;
  batchNo: string;
  quantity: number;
  reorderPoint: number;
};

export type ExpiryAlertSeverity = "warning" | "critical";

export type ExpiryAlert = {
  batchId: string;
  productId: string;
  productName: string;
  batchNo: string;
  expiryDate: string;
  daysLeft: number;
  quantity: number;
  severity: ExpiryAlertSeverity;
};

export type ReorderSuggestion = {
  productId: string;
  productName: string;
  unitsSold30d: number;
  onHand: number;
  reorderHint: number;
  suggestedQty: number;
  rationale: string;
};

type BatchRow = {
  id: string;
  product_id: string;
  quantity: number;
  expiry_date: string | null;
  created_at: string;
};

/** UTC YYYY-MM-DD — align with Postgres `current_date` in UTC sessions. */
export function utcTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

export function isBatchSellable(expiryDate: string | null, todayStr: string): boolean {
  if (expiryDate === null || expiryDate === undefined) return true;
  return expiryDate >= todayStr;
}

/** FIFO: earliest expiry first; null expiry last; then created_at, id. */
export function sortBatchesFifo(a: BatchRow, b: BatchRow): number {
  if (a.expiry_date === null && b.expiry_date === null) {
    const tc = a.created_at.localeCompare(b.created_at);
    if (tc !== 0) return tc;
    return a.id.localeCompare(b.id);
  }
  if (a.expiry_date === null) return 1;
  if (b.expiry_date === null) return -1;
  const ed = a.expiry_date.localeCompare(b.expiry_date);
  if (ed !== 0) return ed;
  const tc = a.created_at.localeCompare(b.created_at);
  if (tc !== 0) return tc;
  return a.id.localeCompare(b.id);
}

export async function fetchSellableBatchesForProduct(
  supabase: SupabaseClient,
  businessId: string,
  productId: string,
  todayStr = utcTodayDateString()
): Promise<BatchRow[]> {
  const { data, error } = await supabase
    .from("inventory_batches")
    .select("id, product_id, quantity, expiry_date, created_at")
    .eq("business_id", businessId)
    .eq("product_id", productId)
    .gt("quantity", 0);

  if (error) throw error;

  const rows = (data ?? []) as BatchRow[];
  return rows
    .filter((r) => isBatchSellable(r.expiry_date, todayStr))
    .sort(sortBatchesFifo);
}

/**
 * Simulates FIFO against sellable (non-expired) batches. Matches DB trigger ordering.
 */
export function fifoRemainingAfterSale(batches: BatchRow[], need: number): number {
  let remaining = need;
  const sorted = [...batches].sort(sortBatchesFifo);
  for (const b of sorted) {
    const q = Number(b.quantity);
    const take = Math.min(remaining, q);
    remaining -= take;
    if (remaining <= 0) return 0;
  }
  return remaining;
}

/**
 * Validates that each product line can be fulfilled from non-expired stock (FIFO).
 * Actual deduction runs in PostgreSQL when the invoice is posted.
 */
export async function validateStockForSale(
  supabase: SupabaseClient,
  businessId: string,
  lines: SaleLine[]
): Promise<StockValidationResult> {
  const todayStr = utcTodayDateString();
  const errors: StockValidationResult["errors"] = [];

  const productIds = Array.from(new Set(lines.map((l) => l.productId)));
  const names = new Map<string, string>();
  if (productIds.length > 0) {
    const { data: products } = await supabase
      .from("products")
      .select("id, name")
      .eq("business_id", businessId)
      .in("id", productIds);
    for (const p of products ?? []) {
      names.set(p.id as string, (p.name as string) ?? "Product");
    }
  }

  for (const line of lines) {
    if (line.quantity <= 0) {
      errors.push({
        productId: line.productId,
        productName: names.get(line.productId),
        message: "Quantity must be greater than zero.",
      });
      continue;
    }

    const batches = await fetchSellableBatchesForProduct(
      supabase,
      businessId,
      line.productId,
      todayStr
    );
    const short = fifoRemainingAfterSale(batches, line.quantity);
    if (short > 0) {
      const { data: allBatches } = await supabase
        .from("inventory_batches")
        .select("quantity")
        .eq("business_id", businessId)
        .eq("product_id", line.productId)
        .gt("quantity", 0);

      const totalAny = (allBatches ?? []).reduce(
        (s, r) => s + Number((r as { quantity: unknown }).quantity),
        0
      );

      const name = names.get(line.productId) ?? "Product";
      if (totalAny >= line.quantity) {
        errors.push({
          productId: line.productId,
          productName: name,
          message: `Insufficient sellable stock (short by ${short}). Expired batches cannot be sold — remove or adjust quantity.`,
        });
      } else {
        errors.push({
          productId: line.productId,
          productName: name,
          message: `Insufficient stock (short by ${short}).`,
        });
      }
    }
  }

  return { ok: errors.length === 0, errors };
}

/** Same as {@link validateStockForSale} — DB triggers perform FIFO deduction on post. */
export { validateStockForSale as deductStock };

export async function checkLowStock(
  supabase: SupabaseClient,
  businessId: string
): Promise<LowStockBatch[]> {
  const { data: products } = await supabase
    .from("products")
    .select("id, name")
    .eq("business_id", businessId);

  const productIds = (products ?? []).map((p) => p.id as string);
  const names = new Map(
    (products ?? []).map((p) => [p.id as string, (p.name as string) ?? "—"])
  );

  if (productIds.length === 0) return [];

  const { data: batches, error } = await supabase
    .from("inventory_batches")
    .select("id, product_id, batch_no, quantity, reorder_point")
    .eq("business_id", businessId)
    .in("product_id", productIds)
    .gt("quantity", 0);

  if (error) throw error;

  const out: LowStockBatch[] = [];
  for (const b of batches ?? []) {
    const q = Number(b.quantity);
    const rp = Number(b.reorder_point ?? 10);
    if (q > 0 && q <= rp) {
      const pid = b.product_id as string;
      out.push({
        batchId: b.id as string,
        productId: pid,
        productName: names.get(pid) ?? "—",
        batchNo: b.batch_no as string,
        quantity: q,
        reorderPoint: rp,
      });
    }
  }
  return out;
}

export async function getExpiryAlerts(
  supabase: SupabaseClient,
  businessId: string
): Promise<ExpiryAlert[]> {
  const { data: products } = await supabase
    .from("products")
    .select("id, name")
    .eq("business_id", businessId);

  const productIds = (products ?? []).map((p) => p.id as string);
  const names = new Map(
    (products ?? []).map((p) => [p.id as string, (p.name as string) ?? "—"])
  );

  if (productIds.length === 0) return [];

  const { data: batches, error } = await supabase
    .from("inventory_batches")
    .select("id, product_id, batch_no, expiry_date, quantity")
    .eq("business_id", businessId)
    .in("product_id", productIds)
    .gt("quantity", 0);

  if (error) throw error;

  const alerts: ExpiryAlert[] = [];
  for (const b of batches ?? []) {
    const exp = b.expiry_date as string | null;
    if (!exp) continue;
    const daysLeft = daysUntilExpiry(exp);
    if (daysLeft === null || daysLeft < 0) continue;
    if (daysLeft > 30) continue;

    const severity: ExpiryAlertSeverity = daysLeft < 7 ? "critical" : "warning";
    const pid = b.product_id as string;
    alerts.push({
      batchId: b.id as string,
      productId: pid,
      productName: names.get(pid) ?? "—",
      batchNo: b.batch_no as string,
      expiryDate: exp,
      daysLeft,
      quantity: Number(b.quantity),
      severity,
    });
  }

  alerts.sort((a, b) => a.daysLeft - b.daysLeft);
  return alerts;
}

export async function getReorderSuggestions(
  supabase: SupabaseClient,
  businessId: string,
  limit = 10
): Promise<ReorderSuggestion[]> {
  const now = new Date();
  const start30 = new Date(now);
  start30.setUTCDate(start30.getUTCDate() - 30);

  const { data: products } = await supabase
    .from("products")
    .select("id, name")
    .eq("business_id", businessId);

  const productList = products ?? [];
  const productIds = productList.map((p) => p.id as string);
  const productNames = new Map(
    productList.map((p) => [p.id as string, (p.name as string) ?? "Unknown"])
  );

  if (productIds.length === 0) return [];

  const { data: invoices30 } = await supabase
    .from("invoices")
    .select("id")
    .eq("business_id", businessId)
    .eq("status", "posted")
    .gte("created_at", start30.toISOString());

  const invoiceIds30 = (invoices30 ?? []).map((i) => i.id as string);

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
    .select("product_id, quantity, reorder_point")
    .in("product_id", productIds);

  type StockAgg = { onHand: number; maxReorder: number };
  const stockByProduct = new Map<string, StockAgg>();

  for (const b of batches ?? []) {
    const pid = b.product_id as string;
    const qty = Number(b.quantity);
    const rp = Number(b.reorder_point ?? 10);
    const prev = stockByProduct.get(pid) ?? { onHand: 0, maxReorder: 0 };
    prev.onHand += qty;
    prev.maxReorder = Math.max(prev.maxReorder, rp);
    stockByProduct.set(pid, prev);
  }

  const restock: ReorderSuggestion[] = [];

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
  return restock.slice(0, limit);
}
