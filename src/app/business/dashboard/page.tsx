import { DashboardAnalyticsSection } from "@/components/dashboard/dashboard-analytics";
import { DashboardInsightsPanel } from "@/components/dashboard/dashboard-insights";
import { DashboardStatCards } from "@/components/dashboard/dashboard-stat-cards";
import { getEffectiveBillingPlan } from "@/lib/billing/effective-plan";
import { planHasFeature } from "@/lib/billing/plans";
import { loadPharmacyAiInsights } from "@/lib/insights/pharmacy-insights";
import { createClient } from "@/lib/supabase/server";
import { loadDashboardMetrics } from "@/lib/supabase/dashboard-data";
import { getRoleForUser } from "@/lib/supabase/profile";
import { ROLE_LABELS } from "@/types/roles";

export default async function DashboardOverviewPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return (
      <div className="mx-auto flex max-w-6xl flex-col gap-8">
        <p className="text-sm text-muted-foreground">Loading dashboard…</p>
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

  const billingPlan = await getEffectiveBillingPlan(supabase, businessId);
  const showAdvancedAnalytics = planHasFeature(
    billingPlan,
    "advancedAnalytics"
  );

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  const name =
    profile?.full_name?.trim() ||
    (user.user_metadata?.full_name as string | undefined)?.trim() ||
    user.email?.split("@")[0] ||
    "there";

  const [metrics, aiInsights] = await Promise.all([
    loadDashboardMetrics(supabase, businessId),
    businessId
      ? loadPharmacyAiInsights(supabase, businessId)
      : Promise.resolve(null),
  ]);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
          Hello, {name}
        </h1>
        <p className="text-muted-foreground">
          You are signed in as {ROLE_LABELS[role]}. Metrics use posted invoices
          and live inventory for your business.
        </p>
        {!businessId ? (
          <p className="mt-2 text-sm text-amber-800 dark:text-amber-200">
            Set <code className="rounded bg-muted px-1">business_id</code> on your
            user to load sales and stock KPIs.
          </p>
        ) : null}
      </div>

      <DashboardStatCards
        totalSalesRevenue={metrics.totalSalesRevenue}
        todayRevenue={metrics.todayRevenue}
        lowStockCount={metrics.lowStockCount}
        expiryAlertCount={metrics.expiryAlertCount}
        hasBusiness={!!businessId}
      />

      {aiInsights ? <DashboardInsightsPanel insights={aiInsights} /> : null}

      <DashboardAnalyticsSection
        salesOverTime={metrics.salesOverTime}
        topMedicines={metrics.topMedicines}
        showAdvancedAnalytics={showAdvancedAnalytics}
      />
    </div>
  );
}
