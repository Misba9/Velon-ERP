import type { SupabaseClient } from "@supabase/supabase-js";

export type SubscriptionAccessState = "active" | "expired" | "none";

/**
 * Paid business app access: active subscription row with valid (or open-ended) expiry.
 */
export async function getSubscriptionAccessState(
  supabase: SupabaseClient,
  businessId: string | null
): Promise<SubscriptionAccessState> {
  if (!businessId) return "none";

  const { data: rows } = await supabase
    .from("subscriptions")
    .select("status, expiry_date")
    .eq("business_id", businessId)
    .order("created_at", { ascending: false });

  if (!rows?.length) return "none";

  const now = new Date();
  for (const row of rows) {
    if (row.status !== "active") continue;
    if (!row.expiry_date) return "active";
    const end = new Date(row.expiry_date as string);
    end.setHours(23, 59, 59, 999);
    if (!Number.isNaN(end.getTime()) && end >= now) return "active";
  }

  const hadActiveRow = rows.some((r) => r.status === "active");
  if (hadActiveRow) return "expired";

  const anyTerminal = rows.some(
    (r) =>
      r.status === "expired" ||
      r.status === "cancelled" ||
      r.status === "past_due"
  );
  if (anyTerminal) return "expired";

  return "none";
}
