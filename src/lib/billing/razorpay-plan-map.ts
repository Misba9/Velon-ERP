import type { BillingPlan } from "./plans";

export function billingPlanFromRazorpayPlanId(
  planId: string | undefined
): BillingPlan | null {
  if (!planId) return null;
  if (planId === process.env.RAZORPAY_PLAN_STARTER) return "starter";
  if (planId === process.env.RAZORPAY_PLAN_PRO) return "pro";
  if (planId === process.env.RAZORPAY_PLAN_PREMIUM) return "premium";
  return null;
}
