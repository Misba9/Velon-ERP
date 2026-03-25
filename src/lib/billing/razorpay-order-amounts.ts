import type { BillingPlan } from "./plans";
import { normalizePlan } from "./plans";

/** Amounts in paise (INR). Override with RAZORPAY_ORDER_AMOUNT_*_PAISE env vars. */
const DEFAULT_ORDER_AMOUNT_PAISE: Record<BillingPlan, number> = {
  starter: 999_00,
  pro: 249_900,
  premium: 499_900,
};

function parsePaise(raw: string | undefined, fallback: number): number {
  const n = Number.parseInt(raw ?? "", 10);
  if (Number.isFinite(n) && n >= 100) return n;
  return fallback;
}

export function getPlanOrderAmountPaise(plan: BillingPlan): number {
  const env: Record<BillingPlan, string | undefined> = {
    starter: process.env.RAZORPAY_ORDER_AMOUNT_STARTER_PAISE,
    pro: process.env.RAZORPAY_ORDER_AMOUNT_PRO_PAISE,
    premium: process.env.RAZORPAY_ORDER_AMOUNT_PREMIUM_PAISE,
  };
  return parsePaise(env[plan], DEFAULT_ORDER_AMOUNT_PAISE[plan]);
}

export function parsePlanFromBody(body: unknown): BillingPlan | null {
  if (!body || typeof body !== "object") return null;
  const p = (body as { plan?: string }).plan;
  if (typeof p !== "string") return null;
  const n = normalizePlan(p);
  return n;
}
