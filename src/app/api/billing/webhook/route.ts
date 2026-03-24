import { billingPlanFromRazorpayPlanId } from "@/lib/billing/razorpay-plan-map";
import { normalizePlan, type BillingPlan } from "@/lib/billing/plans";
import { createServiceRoleClient } from "@/lib/supabase/service";
import { createHmac, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

type RzNotes = { business_id?: string; app_plan?: string };

type RzSubscriptionEntity = {
  id: string;
  plan_id?: string;
  status?: string;
  current_end?: number | null;
  notes?: RzNotes;
};

function expiryDate(entity: RzSubscriptionEntity): string | null {
  if (entity.current_end == null) return null;
  const ms = Number(entity.current_end) * 1000;
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

function resolvePlan(entity: RzSubscriptionEntity): BillingPlan {
  const fromNotes = entity.notes?.app_plan;
  if (fromNotes) return normalizePlan(fromNotes);
  const fromPlan = billingPlanFromRazorpayPlanId(entity.plan_id);
  return fromPlan ?? "starter";
}

function verifySignature(rawBody: string, signature: string | null, secret: string) {
  if (!signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  try {
    const a = Buffer.from(signature, "utf8");
    const b = Buffer.from(expected, "utf8");
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

async function syncSubscriptionRow(
  admin: ReturnType<typeof createServiceRoleClient>,
  entity: RzSubscriptionEntity,
  dbStatus: "pending" | "active" | "past_due" | "cancelled" | "expired"
) {
  const plan = resolvePlan(entity);
  const exp = expiryDate(entity);
  const businessId = entity.notes?.business_id;

  const { data: existing } = await admin
    .from("subscriptions")
    .select("id, business_id")
    .eq("razorpay_subscription_id", entity.id)
    .maybeSingle();

  if (existing) {
    const { error } = await admin
      .from("subscriptions")
      .update({
        plan,
        status: dbStatus,
        expiry_date: exp,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existing.id);

    if (error) throw error;

    const bid = existing.business_id as string | null;
    if (dbStatus === "active" && bid) {
      await admin
        .from("subscriptions")
        .update({
          status: "cancelled",
          updated_at: new Date().toISOString(),
        })
        .eq("business_id", bid)
        .eq("status", "active")
        .neq("id", existing.id);

      await admin
        .from("businesses")
        .update({
          subscription_plan: plan,
          updated_at: new Date().toISOString(),
        })
        .eq("id", bid);
    }

    if (bid && (dbStatus === "cancelled" || dbStatus === "expired")) {
      const { data: activeRow } = await admin
        .from("subscriptions")
        .select("plan")
        .eq("business_id", bid)
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      const nextPlan = activeRow?.plan
        ? normalizePlan(activeRow.plan as string)
        : "starter";
      await admin
        .from("businesses")
        .update({
          subscription_plan: nextPlan,
          updated_at: new Date().toISOString(),
        })
        .eq("id", bid);
    }
    return;
  }

  if (!businessId) {
    console.warn("Razorpay webhook: missing business_id for new sub", entity.id);
    return;
  }

  const { error: insErr } = await admin.from("subscriptions").insert({
    business_id: businessId,
    plan,
    status: dbStatus,
    expiry_date: exp,
    razorpay_subscription_id: entity.id,
  });

  if (insErr) throw insErr;

  if (dbStatus === "active") {
    const { data: row } = await admin
      .from("subscriptions")
      .select("id")
      .eq("razorpay_subscription_id", entity.id)
      .maybeSingle();

    if (row?.id) {
      await admin
        .from("subscriptions")
        .update({
          status: "cancelled",
          updated_at: new Date().toISOString(),
        })
        .eq("business_id", businessId)
        .eq("status", "active")
        .neq("id", row.id);
    }

    await admin
      .from("businesses")
      .update({
        subscription_plan: plan,
        updated_at: new Date().toISOString(),
      })
      .eq("id", businessId);
  }
}

export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
  }

  const raw = await request.text();
  const sig = request.headers.get("x-razorpay-signature");
  if (!verifySignature(raw, sig, secret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: {
    event?: string;
    payload?: {
      subscription?: { entity?: RzSubscriptionEntity };
      payment?: { entity?: { subscription_id?: string; status?: string } };
    };
  };
  try {
    payload = JSON.parse(raw) as typeof payload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const event = payload.event ?? "";
  let admin: ReturnType<typeof createServiceRoleClient>;
  try {
    admin = createServiceRoleClient();
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Server misconfigured" }, { status: 503 });
  }

  try {
    if (event === "subscription.activated" || event === "subscription.charged") {
      const entity = payload.payload?.subscription?.entity;
      if (entity?.id) {
        await syncSubscriptionRow(admin, entity, "active");
      }
      return NextResponse.json({ ok: true });
    }

    if (
      event === "subscription.authenticated" ||
      event === "subscription.pending"
    ) {
      const entity = payload.payload?.subscription?.entity;
      if (entity?.id) {
        await syncSubscriptionRow(admin, entity, "pending");
      }
      return NextResponse.json({ ok: true });
    }

    if (event === "subscription.halted") {
      const entity = payload.payload?.subscription?.entity;
      if (entity?.id) {
        await syncSubscriptionRow(admin, entity, "past_due");
      }
      return NextResponse.json({ ok: true });
    }

    if (
      event === "subscription.cancelled" ||
      event === "subscription.completed"
    ) {
      const entity = payload.payload?.subscription?.entity;
      if (entity?.id) {
        const st =
          event === "subscription.completed" ? "expired" : "cancelled";
        await syncSubscriptionRow(admin, entity, st);
      }
      return NextResponse.json({ ok: true });
    }

    if (event === "payment.failed") {
      const pay = payload.payload?.payment?.entity;
      const subId = pay?.subscription_id;
      if (subId) {
        const { data: row } = await admin
          .from("subscriptions")
          .select("id")
          .eq("razorpay_subscription_id", subId)
          .maybeSingle();
        if (row) {
          await admin
            .from("subscriptions")
            .update({
              status: "past_due",
              updated_at: new Date().toISOString(),
            })
            .eq("id", row.id);
        }
      }
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: true, ignored: event });
  } catch (e) {
    console.error("Razorpay webhook handler error", e);
    return NextResponse.json({ error: "Handler failed" }, { status: 500 });
  }
}
