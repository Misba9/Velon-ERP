import {
  Card,
  CardDescription,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getEffectiveBillingPlan } from "@/lib/billing/effective-plan";
import { planHasFeature } from "@/lib/billing/plans";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPartnersPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return (
      <div className="mx-auto max-w-3xl">
        <Card>
          <CardHeader>
            <CardTitle>Partners</CardTitle>
            <CardDescription>Loading partner workspace…</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const { data: userRow } = await supabase
    .from("users")
    .select("business_id")
    .eq("id", user.id)
    .maybeSingle();

  const businessId = (userRow?.business_id as string | null) ?? null;
  const plan = await getEffectiveBillingPlan(supabase, businessId);
  const hasPartnerModules = planHasFeature(plan, "partnerModules");

  return (
    <div className="mx-auto max-w-3xl">
      <Card>
        <CardHeader>
          <CardTitle>Partners</CardTitle>
          <CardDescription>
            Manage sales partners and commissions. Restricted to business
            owners.
          </CardDescription>
        </CardHeader>
        {!hasPartnerModules ? (
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Upgrade your plan from Billing to unlock partner module features.
            </p>
          </CardContent>
        ) : null}
      </Card>
    </div>
  );
}
