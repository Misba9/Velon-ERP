import { computeDesiredNotifications } from "@/lib/notifications/compute";
import { requireActiveBusinessSubscription } from "@/lib/api/require-business-subscription";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST() {
  const gate = await requireActiveBusinessSubscription();
  if ("error" in gate) return gate.error;
  const { supabase, user } = gate;

  const { data: userRow } = await supabase
    .from("users")
    .select("business_id")
    .eq("id", user.id)
    .maybeSingle();

  const businessId = (userRow?.business_id as string | null) ?? null;
  if (!businessId) {
    await supabase
      .from("user_notifications")
      .delete()
      .eq("user_id", user.id)
      .in("type", ["low_stock", "expiry_alert", "subscription_expiry"]);
    return NextResponse.json({ ok: true, synced: 0 });
  }

  const { data: products } = await supabase
    .from("products")
    .select("id, name")
    .eq("business_id", businessId);

  const productIds = (products ?? []).map((p) => p.id as string);
  let batches: {
    id: string;
    product_id: string;
    batch_no: string;
    quantity: number;
    reorder_point: number;
    expiry_date: string | null;
  }[] = [];

  if (productIds.length > 0) {
    const { data: batchRows } = await supabase
      .from("inventory_batches")
      .select("id, product_id, batch_no, quantity, reorder_point, expiry_date")
      .in("product_id", productIds);
    batches = (batchRows ?? []) as typeof batches;
  }

  const { data: subs } = await supabase
    .from("subscriptions")
    .select("id, plan, status, expiry_date")
    .eq("business_id", businessId);

  const desired = computeDesiredNotifications(
    batches,
    (products ?? []) as { id: string; name: string }[],
    (subs ?? []) as {
      id: string;
      plan: string;
      status: string;
      expiry_date: string | null;
    }[]
  );

  const desiredKeys = new Set(desired.map((d) => d.reference_key));

  const { data: existing } = await supabase
    .from("user_notifications")
    .select("id, reference_key, title, body, read_at")
    .eq("user_id", user.id)
    .in("type", ["low_stock", "expiry_alert", "subscription_expiry"]);

  const existingByKey = new Map(
    (existing ?? []).map((r) => [r.reference_key as string, r])
  );

  const staleIds = (existing ?? [])
    .filter((row) => !desiredKeys.has(row.reference_key as string))
    .map((row) => row.id as string);
  if (staleIds.length > 0) {
    await supabase.from("user_notifications").delete().in("id", staleIds);
  }

  for (const d of desired) {
    const prev = existingByKey.get(d.reference_key);
    if (prev) {
      if (prev.title !== d.title || prev.body !== d.body) {
        await supabase
          .from("user_notifications")
          .update({ title: d.title, body: d.body, business_id: businessId })
          .eq("id", prev.id);
      }
    } else {
      await supabase.from("user_notifications").insert({
        user_id: user.id,
        business_id: businessId,
        type: d.type,
        reference_key: d.reference_key,
        title: d.title,
        body: d.body,
        action_href: d.action_href,
      });
    }
  }

  return NextResponse.json({ ok: true, synced: desired.length });
}
