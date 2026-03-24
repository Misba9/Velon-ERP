import { BillingPlansClient } from "@/components/billing/billing-plans-client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { publicEnv } from "@/config/env";
import { getEffectiveBillingPlan } from "@/lib/billing/effective-plan";
import { normalizePlan, PLAN_LABELS } from "@/lib/billing/plans";
import { createClient } from "@/lib/supabase/server";
import { getRoleForUser } from "@/lib/supabase/profile";

export default async function BillingPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-8">
        <p className="text-sm text-muted-foreground">Loading billing…</p>
      </div>
    );
  }
  const role = await getRoleForUser(supabase, user);

  const { data: userRow } = await supabase
    .from("users")
    .select("business_id")
    .eq("id", user.id)
    .maybeSingle();

  const businessId = (userRow?.business_id as string | null) ?? null;
  const effectivePlan = await getEffectiveBillingPlan(supabase, businessId);

  const { data: pendingOrActive } = businessId
    ? await supabase
        .from("subscriptions")
        .select("id, plan, status, expiry_date, razorpay_subscription_id")
        .eq("business_id", businessId)
        .in("status", ["pending", "active", "past_due"])
        .order("created_at", { ascending: false })
        .limit(5)
    : { data: null };

  const hasKey =
    Boolean(publicEnv.razorpay.publicKeyId) ||
    Boolean(process.env.RAZORPAY_KEY_ID);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
          Billing
        </h1>
        <p className="text-muted-foreground">
          Manage your Razorpay subscription. Features unlock when payment is
          confirmed (webhook).
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your plan</CardTitle>
          <CardDescription>
            Effective entitlements:{" "}
            <span className="font-medium text-foreground">
              {PLAN_LABELS[effectivePlan]}
            </span>
            {businessId ? null : (
              <span className="block pt-2 text-amber-800 dark:text-amber-200">
                Link your user to a business to subscribe and sync usage.
              </span>
            )}
          </CardDescription>
        </CardHeader>
      </Card>

      {pendingOrActive && pendingOrActive.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent subscriptions</CardTitle>
            <CardDescription>
              Status of your latest Razorpay-linked rows for this business.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-inside list-disc space-y-1 text-sm text-muted-foreground">
              {pendingOrActive.map((s) => {
                const p = normalizePlan(s.plan as string);
                return (
                  <li key={s.id as string}>
                    {PLAN_LABELS[p]} — {s.status}
                    {s.expiry_date ? ` · renews / ends ${s.expiry_date}` : ""}
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      <BillingPlansClient
        currentPlan={effectivePlan}
        canSubscribe={role === "business_owner" && !!businessId}
        hasConfiguredCheckout={hasKey}
      />

      {role === "staff" ? (
        <p className="text-sm text-muted-foreground">
          Only business owners can start or change subscriptions.
        </p>
      ) : null}
    </div>
  );
}
