import { getPlanOrderAmountPaise } from "@/lib/billing/razorpay-order-amounts";
import {
  getRazorpayKeyId,
  getRazorpayKeySecret,
} from "@/lib/billing/razorpay-keys";
import { verifyRazorpayPaymentSignature } from "@/lib/billing/verify-razorpay-payment";
import { normalizePlan } from "@/lib/billing/plans";
import { createClient } from "@/lib/supabase/server";
import { getUserProfile } from "@/lib/supabase/profile";
import { createServiceRoleClient } from "@/lib/supabase/service";
import Razorpay from "razorpay";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function parseVerifyBody(body: unknown): {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
} | null {
  if (!body || typeof body !== "object") return null;
  const o = body as Record<string, unknown>;
  const p = o.razorpay_payment_id;
  const ord = o.razorpay_order_id;
  const sig = o.razorpay_signature;
  if (typeof p !== "string" || typeof ord !== "string" || typeof sig !== "string")
    return null;
  if (!p.trim() || !ord.trim() || !sig.trim()) return null;
  return {
    razorpay_payment_id: p.trim(),
    razorpay_order_id: ord.trim(),
    razorpay_signature: sig.trim(),
  };
}

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = parseVerifyBody(json);
  if (!parsed) {
    return NextResponse.json({ error: "Missing payment fields" }, { status: 400 });
  }

  const keyId = getRazorpayKeyId();
  const keySecret = getRazorpayKeySecret();
  if (!keyId || !keySecret) {
    return NextResponse.json({ error: "Billing is not configured" }, { status: 503 });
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
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (
    !verifyRazorpayPaymentSignature(
      parsed.razorpay_order_id,
      parsed.razorpay_payment_id,
      parsed.razorpay_signature,
      keySecret
    )
  ) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });

  let order: {
    id?: string;
    amount?: number;
    notes?: Record<string, string>;
  };
  try {
    order = (await razorpay.orders.fetch(parsed.razorpay_order_id)) as typeof order;
  } catch {
    return NextResponse.json({ error: "Could not verify order" }, { status: 502 });
  }

  const notes = order.notes ?? {};
  if (notes.user_id !== user.id) {
    return NextResponse.json({ error: "Order does not belong to this user" }, { status: 403 });
  }

  const plan = normalizePlan(notes.app_plan);
  const expectedAmount = getPlanOrderAmountPaise(plan);
  const orderAmount =
    typeof order.amount === "number" ? order.amount : Number(order.amount);
  if (!Number.isFinite(orderAmount) || orderAmount !== expectedAmount) {
    return NextResponse.json({ error: "Amount mismatch" }, { status: 400 });
  }

  let payment: { status?: string; order_id?: string };
  try {
    payment = (await razorpay.payments.fetch(
      parsed.razorpay_payment_id
    )) as typeof payment;
  } catch {
    return NextResponse.json({ error: "Could not verify payment" }, { status: 502 });
  }

  if (payment.order_id && payment.order_id !== parsed.razorpay_order_id) {
    return NextResponse.json({ error: "Payment order mismatch" }, { status: 400 });
  }

  const st = (payment.status ?? "").toLowerCase();
  if (st !== "captured" && st !== "authorized") {
    return NextResponse.json({ error: "Payment not completed" }, { status: 400 });
  }

  const admin = createServiceRoleClient();

  const { data: existingSub } = await admin
    .from("subscriptions")
    .select("id")
    .eq("razorpay_order_id", parsed.razorpay_order_id)
    .maybeSingle();

  if (existingSub?.id) {
    return NextResponse.json({ ok: true, redirect: "/business/dashboard" });
  }

  const expiry = new Date();
  expiry.setUTCDate(expiry.getUTCDate() + 30);
  const expiryDate = expiry.toISOString().slice(0, 10);

  if (businessId) {
    const { data: owned } = await admin
      .from("businesses")
      .select("id")
      .eq("id", businessId)
      .eq("owner_id", user.id)
      .maybeSingle();

    if (!owned?.id) {
      return NextResponse.json(
        { error: "Your account already has a business." },
        { status: 400 }
      );
    }

    const { error: recoverErr } = await admin.from("subscriptions").insert({
      business_id: businessId,
      plan,
      status: "active",
      expiry_date: expiryDate,
      razorpay_order_id: parsed.razorpay_order_id,
    });

    if (recoverErr) {
      if (recoverErr.code === "23505") {
        return NextResponse.json({ ok: true, redirect: "/business/dashboard" });
      }
      console.error("verify: subscription recovery insert", recoverErr);
      return NextResponse.json(
        { error: recoverErr.message ?? "Could not create subscription" },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, redirect: "/business/dashboard" });
  }

  const businessName =
    (notes.business_name && notes.business_name.trim()) ||
    `${user.email?.split("@")[0] ?? "My"} Business`;

  const { data: orphan } = await admin
    .from("businesses")
    .select("id")
    .eq("owner_id", user.id)
    .limit(1)
    .maybeSingle();

  let bid: string;

  if (orphan?.id) {
    bid = orphan.id as string;
  } else {
    const { data: biz, error: bizErr } = await admin
      .from("businesses")
      .insert({
        name: businessName.slice(0, 500),
        type: "pharmacy",
        country: "IN",
        subscription_plan: plan,
        owner_id: user.id,
      })
      .select("id")
      .single();

    if (bizErr || !biz?.id) {
      console.error("verify: business insert", bizErr);
      return NextResponse.json(
        { error: bizErr?.message ?? "Could not create business" },
        { status: 500 }
      );
    }
    bid = biz.id as string;
  }

  const { error: profErr } = await admin
    .from("profiles")
    .update({ business_id: bid, updated_at: new Date().toISOString() })
    .eq("id", user.id);

  if (profErr) {
    console.error("verify: profile update", profErr);
    return NextResponse.json(
      { error: profErr.message ?? "Could not link profile" },
      { status: 500 }
    );
  }

  const { error: userErr } = await admin
    .from("users")
    .update({ business_id: bid, updated_at: new Date().toISOString() })
    .eq("id", user.id);

  if (userErr) {
    console.error("verify: users update", userErr);
  }

  const { error: subErr } = await admin.from("subscriptions").insert({
    business_id: bid,
    plan,
    status: "active",
    expiry_date: expiryDate,
    razorpay_order_id: parsed.razorpay_order_id,
  });

  if (subErr) {
    if (subErr.code === "23505") {
      return NextResponse.json({ ok: true, redirect: "/business/dashboard" });
    }
    console.error("verify: subscription insert", subErr);
    return NextResponse.json(
      { error: subErr.message ?? "Could not create subscription" },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, redirect: "/business/dashboard" });
}
