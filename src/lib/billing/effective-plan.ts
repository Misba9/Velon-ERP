import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizePlan, type BillingPlan } from "./plans";

/**
 * Active subscription row wins; otherwise fall back to businesses.subscription_plan.
 * Pending checkout does not unlock paid features.
 */
export async function getEffectiveBillingPlan(
  supabase: SupabaseClient,
  businessId: string | null
): Promise<BillingPlan> {
  if (!businessId) return "starter";

  const { data: sub } = await supabase
    .from("subscriptions")
    .select("plan, status, expiry_date")
    .eq("business_id", businessId)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (sub) {
    const plan = normalizePlan(sub.plan as string);
    if (sub.expiry_date) {
      const end = new Date(sub.expiry_date as string);
      end.setHours(23, 59, 59, 999);
      if (!Number.isNaN(end.getTime()) && end < new Date()) {
        /* expired — fall through */
      } else {
        return plan;
      }
    } else {
      return plan;
    }
  }

  const { data: pastDue } = await supabase
    .from("subscriptions")
    .select("id")
    .eq("business_id", businessId)
    .eq("status", "past_due")
    .limit(1)
    .maybeSingle();

  if (pastDue) return "starter";

  const { data: biz } = await supabase
    .from("businesses")
    .select("subscription_plan")
    .eq("id", businessId)
    .maybeSingle();

  return normalizePlan(biz?.subscription_plan as string | null);
}
