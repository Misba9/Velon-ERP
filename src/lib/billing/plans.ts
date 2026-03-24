export const BILLING_PLANS = ["starter", "pro", "premium"] as const;
export type BillingPlan = (typeof BILLING_PLANS)[number];

export type PlanFeatures = {
  pos: boolean;
  inventory: boolean;
  advancedAnalytics: boolean;
  partnerModules: boolean;
  maxUsers: number | null;
};

export const PLAN_FEATURES: Record<BillingPlan, PlanFeatures> = {
  starter: {
    pos: true,
    inventory: true,
    advancedAnalytics: false,
    partnerModules: false,
    maxUsers: 5,
  },
  pro: {
    pos: true,
    inventory: true,
    advancedAnalytics: true,
    partnerModules: false,
    maxUsers: 25,
  },
  premium: {
    pos: true,
    inventory: true,
    advancedAnalytics: true,
    partnerModules: true,
    maxUsers: null,
  },
};

export const PLAN_LABELS: Record<BillingPlan, string> = {
  starter: "Starter",
  pro: "Pro",
  premium: "Premium",
};

export const PLAN_ORDER: BillingPlan[] = ["starter", "pro", "premium"];

export function normalizePlan(value: string | null | undefined): BillingPlan {
  const v = (value ?? "starter").toLowerCase();
  if (v === "pro") return "pro";
  if (v === "premium") return "premium";
  return "starter";
}

export function getRazorpayPlanId(plan: BillingPlan): string | undefined {
  const env: Record<BillingPlan, string | undefined> = {
    starter: process.env.RAZORPAY_PLAN_STARTER,
    pro: process.env.RAZORPAY_PLAN_PRO,
    premium: process.env.RAZORPAY_PLAN_PREMIUM,
  };
  const id = env[plan];
  return id && id.length > 0 ? id : undefined;
}

export function planHasFeature(
  plan: BillingPlan,
  feature: keyof PlanFeatures
): boolean {
  const f = PLAN_FEATURES[plan][feature];
  return typeof f === "boolean" ? f : true;
}
