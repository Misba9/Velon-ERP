import type { SupabaseClient } from "@supabase/supabase-js";

/** Next batch by FEFO for pricing hint (POS). */
export async function fetchSuggestedPrices(
  supabase: SupabaseClient,
  productIds: string[]
): Promise<Record<string, number>> {
  if (productIds.length === 0) return {};
  const { data, error } = await supabase
    .from("inventory_batches")
    .select("product_id, selling_price, quantity, expiry_date, created_at")
    .in("product_id", productIds)
    .gt("quantity", 0);
  if (error || !data) return {};
  const byProduct = new Map<string, typeof data>();
  for (const row of data) {
    const pid = row.product_id as string;
    const list = byProduct.get(pid) ?? [];
    list.push(row);
    byProduct.set(pid, list);
  }
  const out: Record<string, number> = {};
  byProduct.forEach((list, pid) => {
    list.sort((a, b) => {
      const ae = a.expiry_date ? String(a.expiry_date) : "9999-12-31";
      const be = b.expiry_date ? String(b.expiry_date) : "9999-12-31";
      if (ae !== be) return ae.localeCompare(be);
      return String(a.created_at).localeCompare(String(b.created_at));
    });
    out[pid] = Number(list[0]?.selling_price ?? 0);
  });
  return out;
}

/** GST applied on subtotal (exclusive pricing). */
export function posTotals(
  lines: { quantity: number; unitPrice: number }[],
  gstRatePercent: number
) {
  const subtotal = lines.reduce(
    (s, l) => s + Number(l.quantity) * Number(l.unitPrice),
    0
  );
  const gst = Math.round((subtotal * gstRatePercent) / 100 * 100) / 100;
  const total = Math.round((subtotal + gst) * 100) / 100;
  return { subtotal, gst, total };
}

export function sanitizeIlikeTerm(raw: string) {
  return raw.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

export const POS_PAYMENT_METHODS = [
  "Cash",
  "Card",
  "UPI",
  "Wallet",
  "Bank transfer",
] as const;

export type PosPaymentMethod = (typeof POS_PAYMENT_METHODS)[number];
