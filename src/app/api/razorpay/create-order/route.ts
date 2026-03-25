import {
  getPlanOrderAmountPaise,
  parsePlanFromBody,
} from "@/lib/billing/razorpay-order-amounts";
import {
  getRazorpayKeyId,
  getRazorpayKeySecret,
  getRazorpayPublicKeyId,
} from "@/lib/billing/razorpay-keys";
import { createClient } from "@/lib/supabase/server";
import { getUserProfile } from "@/lib/supabase/profile";
import Razorpay from "razorpay";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function parseBusinessName(body: unknown): string | null {
  if (!body || typeof body !== "object") return null;
  const n = (body as { businessName?: string }).businessName;
  if (typeof n !== "string") return null;
  const t = n.trim();
  return t.length > 0 ? t.slice(0, 200) : null;
}

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const plan = parsePlanFromBody(json);
  if (!plan) {
    return NextResponse.json(
      { error: "Invalid plan. Use starter, pro, or premium." },
      { status: 400 }
    );
  }

  const keyId = getRazorpayKeyId();
  const keySecret = getRazorpayKeySecret();
  const publicKeyId = getRazorpayPublicKeyId();
  if (!keyId || !keySecret || !publicKeyId) {
    return NextResponse.json(
      { error: "Billing is not configured on the server." },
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
      { error: "Only business owners can purchase a plan." },
      { status: 403 }
    );
  }
  if (businessId) {
    return NextResponse.json(
      {
        error:
          "Your account already has a business. Use Billing to change your subscription.",
      },
      { status: 400 }
    );
  }

  const amount = getPlanOrderAmountPaise(plan);
  const businessName = parseBusinessName(json);

  const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });

  const receipt = `rc_${user.id.replace(/-/g, "").slice(0, 12)}_${Date.now()}`.slice(
    0,
    40
  );

  let order: { id: string };
  try {
    order = (await razorpay.orders.create({
      amount,
      currency: "INR",
      receipt,
      notes: {
        user_id: user.id,
        app_plan: plan,
        ...(businessName ? { business_name: businessName } : {}),
      },
    })) as { id: string };
  } catch (e: unknown) {
    const msg =
      e && typeof e === "object" && "error" in e
        ? JSON.stringify((e as { error: unknown }).error)
        : "Razorpay error";
    return NextResponse.json({ error: msg }, { status: 502 });
  }

  return NextResponse.json({
    order_id: order.id,
    amount,
    currency: "INR" as const,
    key_id: publicKeyId,
    plan,
  });
}
