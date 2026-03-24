import type { BillingPlan } from "./plans";
import { PLAN_LABELS } from "./plans";
import { PATHS } from "@/lib/paths";

export type PricingTier = {
  plan: BillingPlan;
  name: string;
  blurb: string;
  priceLabel: string;
  features: string[];
  highlight?: boolean;
  secondaryCta?: { label: string; href: string };
};

/**
 * Centralized pricing config for marketing + onboarding.
 * Razorpay plan IDs are handled server-side via `/lib/billing/plans.ts`.
 */
export const PRICING_TIERS: PricingTier[] = [
  {
    plan: "starter",
    name: PLAN_LABELS.starter,
    blurb: "Essentials for a single location getting organized.",
    priceLabel: "Contact us",
    features: [
      "POS & posted sales",
      "Inventory & batches",
      "Core dashboard",
      "Up to 5 users",
    ],
    secondaryCta: { label: "Get started free", href: PATHS.business.signup },
    highlight: false,
  },
  {
    plan: "pro",
    name: PLAN_LABELS.pro,
    blurb: "Deeper analytics and more seats for growing teams.",
    priceLabel: "Contact us",
    features: [
      "Everything in Starter",
      "Advanced analytics & charts",
      "Smart inventory insights",
      "Up to 25 users",
    ],
    secondaryCta: { label: "Talk to sales", href: PATHS.marketing.demo },
    highlight: true,
  },
  {
    plan: "premium",
    name: PLAN_LABELS.premium,
    blurb: "Partners, commissions, and unlimited scale.",
    priceLabel: "Contact us",
    features: [
      "Everything in Pro",
      "Partner modules & portal",
      "Commission workflows",
      "Unlimited users",
    ],
    secondaryCta: { label: "Book a demo", href: PATHS.marketing.demo },
    highlight: false,
  },
];

