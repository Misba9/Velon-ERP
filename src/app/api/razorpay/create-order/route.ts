import { createClient } from "@/lib/supabase/server";
import { BILLING_PLANS, normalizePlan, type BillingPlan } from "@/lib/billing/plans";
import Razorpay from "razorpay";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const PLAN_PRICE_INR: Record<BillingPlan, number> = {
  starter: 49900,
  pro: 99900,
  premium: 199900,
};

function getRazorpayCredentials() {
  const keyId =
    process.env.RAZORPAY_KEY_ID ??
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ??
    process.env.NEXT_PUBLIC_RAZORPAY_KEY ??
    null;
  const keySecret =
    process.env.RAZORPAY_KEY_SECRET ?? process.env.RAZORPAY_SECRET ?? null;
  return { keyId, keySecret };
}

function parsePlan(body: unknown): BillingPlan | null {
  if (!body || typeof body !== "object") return null;
  const plan = (body as { plan?: string }).plan;
  if (typeof plan !== "string") return null;
  const normalized = normalizePlan(plan);
  return BILLING_PLANS.includes(normalized) ? normalized : null;
}

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const plan = parsePlan(payload);
  if (!plan) {
    return NextResponse.json(
      { error: "Invalid plan. Allowed values: starter, pro, premium." },
      { status: 400 }
    );
  }

  const { keyId, keySecret } = getRazorpayCredentials();
  if (!keyId || !keySecret) {
    return NextResponse.json(
      { error: "Razorpay is not configured on server." },
      { status: 503 }
    );
  }

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const razorpay = new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });

  try {
    const order = await razorpay.orders.create({
      amount: PLAN_PRICE_INR[plan],
      currency: "INR",
      receipt: `plan_${plan}_${user.id.slice(0, 8)}_${Date.now()}`,
      notes: {
        app_plan: plan,
        owner_id: user.id,
      },
    });

    return NextResponse.json({
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      key_id: keyId,
      plan,
    });
  } catch (error: unknown) {
    const message =
      error && typeof error === "object" && "error" in error
        ? JSON.stringify((error as { error: unknown }).error)
        : "Unable to create Razorpay order";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
