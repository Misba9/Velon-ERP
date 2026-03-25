import type { ExpiryFilter, InventoryBatchRow, StockFilter } from "@/types/inventory";

export function daysUntilExpiry(expiryDate: string | null): number | null {
  if (!expiryDate) return null;
  const end = new Date(`${expiryDate}T12:00:00`);
  const start = new Date();
  start.setHours(12, 0, 0, 0);
  return Math.ceil((end.getTime() - start.getTime()) / 86_400_000);
}

export function expiryBucket(
  days: number | null
): "none" | "expired" | "d30" | "d60" | "d90" | "ok" {
  if (days === null) return "none";
  if (days < 0) return "expired";
  if (days <= 30) return "d30";
  if (days <= 60) return "d60";
  if (days <= 90) return "d90";
  return "ok";
}

/** Dashboard / alerts: under 7 days = critical, under 30 days = warning (non-expired). */
export function expiryAlertLevel(
  days: number | null
): "none" | "expired" | "critical" | "warning" | "ok" {
  if (days === null) return "none";
  if (days < 0) return "expired";
  if (days < 7) return "critical";
  if (days < 30) return "warning";
  return "ok";
}

export function matchesExpiryFilter(
  row: InventoryBatchRow,
  filter: ExpiryFilter
): boolean {
  if (filter === "all") return true;
  const d = daysUntilExpiry(row.expiry_date);
  if (d === null) return false;
  if (filter === "expired") return d < 0;
  if (filter === "d30") return d >= 0 && d <= 30;
  if (filter === "d60") return d >= 0 && d <= 60;
  if (filter === "d90") return d >= 0 && d <= 90;
  return true;
}

export function matchesStockFilter(
  row: InventoryBatchRow,
  filter: StockFilter
): boolean {
  if (filter === "all") return true;
  const q = Number(row.quantity);
  if (filter === "out") return q <= 0;
  if (filter === "low") return q > 0 && q <= Number(row.reorder_point);
  if (filter === "ok") return q > Number(row.reorder_point);
  return true;
}

export function inventoryAlertStats(rows: InventoryBatchRow[]) {
  let expired = 0;
  let d30 = 0;
  let d60 = 0;
  let d90 = 0;
  /** Non-expired batches with under 7 days left */
  let expiryCritical = 0;
  /** Non-expired batches with 7–29 days left */
  let expiryWarning = 0;
  let low = 0;
  let out = 0;

  for (const r of rows) {
    const d = daysUntilExpiry(r.expiry_date);
    if (d !== null && d < 0) expired += 1;
    if (d !== null && d >= 0 && d <= 30) d30 += 1;
    if (d !== null && d >= 0 && d <= 60) d60 += 1;
    if (d !== null && d >= 0 && d <= 90) d90 += 1;
    if (d !== null && d >= 0 && d < 7) expiryCritical += 1;
    if (d !== null && d >= 7 && d < 30) expiryWarning += 1;

    const q = Number(r.quantity);
    if (q <= 0) out += 1;
    else if (q <= Number(r.reorder_point)) low += 1;
  }

  return {
    expired,
    d30,
    d60,
    d90,
    expiryCritical,
    expiryWarning,
    low,
    out,
  };
}
