import { createServiceRoleClient } from "@/lib/supabase/service";
import { BILLING_PLANS, normalizePlan, type BillingPlan } from "@/lib/billing/plans";
import { createClient } from "@/lib/supabase/server";
import { createHmac, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

type VerifyPayload = {
  plan?: string;
  razorpay_payment_id?: string;
  razorpay_order_id?: string;
  razorpay_signature?: string;
};

function getRazorpaySecret(): string | null {
  return process.env.RAZORPAY_KEY_SECRET ?? process.env.RAZORPAY_SECRET ?? null;
}

function parsePlan(raw: string | undefined): BillingPlan | null {
  if (typeof raw !== "string") return null;
  const plan = normalizePlan(raw);
  return BILLING_PLANS.includes(plan) ? plan : null;
}

function verifyPaymentSignature(
  orderId: string,
  paymentId: string,
  signature: string,
  secret: string
): boolean {
  const body = `${orderId}|${paymentId}`;
  const expected = createHmac("sha256", secret).update(body).digest("hex");
  try {
    const a = Buffer.from(signature, "utf8");
    const b = Buffer.from(expected, "utf8");
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

function plusDays(days: number): string {
  const now = new Date();
  now.setDate(now.getDate() + days);
  return now.toISOString().slice(0, 10);
}

export async function POST(request: Request) {
  let body: VerifyPayload;
  try {
    body = (await request.json()) as VerifyPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const plan = parsePlan(body.plan);
  const paymentId = body.razorpay_payment_id;
  const orderId = body.razorpay_order_id;
  const signature = body.razorpay_signature;

  if (!plan || !paymentId || !orderId || !signature) {
    return NextResponse.json(
      { error: "Missing required payment verification fields." },
      { status: 400 }
    );
  }

  const secret = getRazorpaySecret();
  if (!secret) {
    return NextResponse.json(
      { error: "Razorpay secret is not configured on server." },
      { status: 503 }
    );
  }

  if (!verifyPaymentSignature(orderId, paymentId, signature, secret)) {
    return NextResponse.json({ error: "Invalid payment signature." }, { status: 401 });
  }

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let admin: ReturnType<typeof createServiceRoleClient>;
  try {
    admin = createServiceRoleClient();
  } catch {
    return NextResponse.json({ error: "Server misconfigured" }, { status: 503 });
  }

  const profileName =
    typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim()
      ? user.user_metadata.full_name.trim()
      : typeof user.user_metadata?.name === "string" && user.user_metadata.name.trim()
        ? user.user_metadata.name.trim()
        : user.email?.split("@")[0] ?? "My";

  const businessName = `${profileName} Business`;
  const nowIso = new Date().toISOString();

  const { data: existingProfile } = await admin
    .from("profiles")
    .select("business_id")
    .eq("id", user.id)
    .maybeSingle();
  const existingBusinessId = (existingProfile?.business_id as string | null) ?? null;

  let businessId = existingBusinessId;
  if (!businessId) {
    const { data: createdBusiness, error: businessInsertError } = await admin
      .from("businesses")
      .insert({
        name: businessName,
        subscription_plan: plan,
      })
      .select("id")
      .single();

    if (businessInsertError || !createdBusiness?.id) {
      return NextResponse.json(
        { error: businessInsertError?.message ?? "Could not create business" },
        { status: 500 }
      );
    }
    businessId = createdBusiness.id as string;
  }

  const { error: subscriptionError } = await admin.from("subscriptions").insert({
    business_id: businessId,
    plan,
    status: "active",
    expiry_date: plusDays(30),
    razorpay_subscription_id: paymentId,
    updated_at: nowIso,
  });

  if (subscriptionError) {
    return NextResponse.json(
      { error: subscriptionError.message ?? "Could not create subscription" },
      { status: 500 }
    );
  }

  const profileUpdate = await admin
    .from("profiles")
    .update({
      business_id: businessId,
      role: "business_owner",
      updated_at: nowIso,
    })
    .eq("id", user.id);

  if (profileUpdate.error) {
    return NextResponse.json(
      { error: profileUpdate.error.message ?? "Could not link profile to business" },
      { status: 500 }
    );
  }

  await admin
    .from("users")
    .update({
      business_id: businessId,
      role: "business_owner",
      updated_at: nowIso,
    })
    .eq("id", user.id);

  await admin
    .from("businesses")
    .update({
      subscription_plan: plan,
      updated_at: nowIso,
    })
    .eq("id", businessId);

  return NextResponse.json({
    ok: true,
    business_id: businessId,
    redirect_to: "/business/dashboard",
  });
}
