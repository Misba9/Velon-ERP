import { createClient } from "@/lib/supabase/server";
import {
  BILLING_PLANS,
  getRazorpayPlanId,
  normalizePlan,
  type BillingPlan,
} from "@/lib/billing/plans";
import { getUserProfile } from "@/lib/supabase/profile";
import Razorpay from "razorpay";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function parsePlan(body: unknown): BillingPlan | null {
  if (!body || typeof body !== "object") return null;
  const p = (body as { plan?: string }).plan;
  if (typeof p !== "string") return null;
  const n = normalizePlan(p);
  return BILLING_PLANS.includes(n) ? n : null;
}

function getRazorpayKeyId(): string | null {
  // Backward-compatible with requirement wording.
  return (
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ??
    process.env.NEXT_PUBLIC_RAZORPAY_KEY ??
    process.env.RAZORPAY_KEY_ID ??
    null
  );
}

function getRazorpaySecret(): string | null {
  // Backward-compatible with requirement wording.
  return (
    process.env.RAZORPAY_KEY_SECRET ??
    process.env.RAZORPAY_SECRET ??
    null
  );
}

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const plan = parsePlan(json);
  if (!plan) {
    return NextResponse.json(
      { error: "Invalid plan. Use starter, pro, or premium." },
      { status: 400 }
    );
  }

  const razorpayKeyId = getRazorpayKeyId();
  const razorpaySecret = getRazorpaySecret();
  if (!razorpayKeyId || !razorpaySecret) {
    return NextResponse.json(
      { error: "Billing is not configured on the server." },
      { status: 503 }
    );
  }

  const razorpayPlanId = getRazorpayPlanId(plan);
  if (!razorpayPlanId) {
    return NextResponse.json(
      {
        error:
          "Razorpay plan id missing for this tier. Set RAZORPAY_PLAN_* env vars.",
      },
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

  const { role, businessId } = await getUserProfile(supabase, user);
  if (role !== "business_owner") {
    return NextResponse.json(
      { error: "Only business owners can start a subscription." },
      { status: 403 }
    );
  }
  if (!businessId) {
    return NextResponse.json(
      { error: "Your account must be linked to a business." },
      { status: 400 }
    );
  }

  const razorpay = new Razorpay({
    key_id: razorpayKeyId,
    key_secret: razorpaySecret,
  });

  // Note: your existing integration uses Razorpay *subscriptions* + webhook.
  // This endpoint is named `/api/create-order` to match your flow request,
  // but it returns the subscription id so the frontend can open Checkout.
  let sub: { id: string };
  try {
    sub = await razorpay.subscriptions.create({
      plan_id: razorpayPlanId,
      customer_notify: 1,
      total_count: 60,
      notes: {
        business_id: businessId,
        app_plan: plan,
      },
    });
  } catch (e: unknown) {
    const msg =
      e && typeof e === "object" && "error" in e
        ? JSON.stringify((e as { error: unknown }).error)
        : "Razorpay error";
    return NextResponse.json({ error: msg }, { status: 502 });
  }

  const { error: insertErr } = await supabase.from("subscriptions").insert({
    business_id: businessId,
    plan,
    status: "pending",
    razorpay_subscription_id: sub.id,
  });

  if (insertErr) {
    return NextResponse.json(
      { error: insertErr.message ?? "Could not save subscription" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    order_id: sub.id,
    key_id: getRazorpayKeyId(),
    plan,
  });
}

