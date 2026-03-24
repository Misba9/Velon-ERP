import { PartnerLeaderboard } from "@/components/partner/partner-leaderboard";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  loadPartnerCommissions,
  loadPartnerLeaderboard,
  loadPartnerLeads,
  partnerDashboardStats,
} from "@/lib/supabase/partner-data";
import { createClient } from "@/lib/supabase/server";
import { getRoleForUser } from "@/lib/supabase/profile";
import { ROLE_LABELS } from "@/types/roles";
import Link from "next/link";
import {
  ArrowRight,
  Handshake,
  Percent,
  Target,
  TrendingUp,
  Wallet,
} from "lucide-react";

const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

export default async function PartnerOverviewPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const role = await getRoleForUser(supabase, user);

  const [leads, commissions, leaderboard] = await Promise.all([
    loadPartnerLeads(supabase, user.id).catch(() => []),
    loadPartnerCommissions(supabase, user.id).catch(() => []),
    loadPartnerLeaderboard(supabase, 25).catch(() => []),
  ]);

  const stats = partnerDashboardStats(leads, commissions);
  const recent = commissions.slice(0, 5);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Partner dashboard
          </h1>
          <p className="text-muted-foreground">
            Signed in as {role ? ROLE_LABELS[role] : "Sales Partner"}. Track pipeline performance,
            conversions, and commissions.
          </p>
        </div>
        <Button asChild variant="default" className="shrink-0 gap-2">
          <Link href="/leads">
            Manage leads
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Open pipeline</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{stats.openPipeline}</p>
            <CardDescription>
              New + contacted + qualified leads
            </CardDescription>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Converted</CardTitle>
            <Handshake className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{stats.convertedCount}</p>
            <CardDescription>Of {stats.leadCount} total leads</CardDescription>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Conversion rate</CardTitle>
            <Percent className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{stats.conversionRate}%</p>
            <CardDescription>Leads moved to won</CardDescription>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Commission MTD</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{inr(stats.mtdCommission)}</p>
            <CardDescription>Posted this month (UTC)</CardDescription>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border/80 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Wallet className="h-5 w-5 text-muted-foreground" />
              Earnings summary
            </CardTitle>
            <CardDescription>
              All-time payouts from recorded conversions (10% of deal or ₹2,500
              default).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-wrap gap-8">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  All time
                </p>
                <p className="text-2xl font-semibold tabular-nums">
                  {inr(stats.allTimeCommission)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Month to date
                </p>
                <p className="text-2xl font-semibold tabular-nums">
                  {inr(stats.mtdCommission)}
                </p>
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm font-medium">Recent commissions</p>
              {recent.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No payouts yet. Convert a lead from the Leads page.
                </p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {recent.map((c) => (
                    <li
                      key={c.id}
                      className="flex justify-between gap-4 border-b border-border/60 py-2 last:border-0"
                    >
                      <span className="text-muted-foreground">
                        {new Date(c.created_at).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                      <span className="font-medium tabular-nums">
                        {inr(Number(c.amount))}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/80 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Leaderboard</CardTitle>
            <CardDescription>
              Ranked by total commission across all partners.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <PartnerLeaderboard
              rows={leaderboard}
              currentPartnerId={user.id}
              compact
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
