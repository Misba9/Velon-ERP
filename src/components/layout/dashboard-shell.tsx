"use client";

import type { SubscriptionAccessState } from "@/lib/auth/subscription-access";
import type { BillingPlan } from "@/lib/billing/plans";
import type { User } from "@supabase/supabase-js";
import type { UserRole } from "@/types/roles";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PATHS } from "@/lib/paths";
import { cn } from "@/lib/utils";

export type SessionKind = "supabase" | "dev" | "admin";

type DashboardShellProps = {
  user: User;
  role: UserRole;
  /** Dashboard passes real plan; other shells default to starter for nav gating. */
  billingPlan?: BillingPlan;
  subscriptionAccess?: SubscriptionAccessState | null;
  sessionKind?: SessionKind;
  layoutVariant?: "default" | "partner";
  settingsHref?: string;
  billingHref?: string;
  children: React.ReactNode;
};

export function DashboardShell({
  user,
  role,
  billingPlan = "starter",
  subscriptionAccess = null,
  sessionKind = "supabase",
  layoutVariant = "default",
  settingsHref = PATHS.business.settings,
  billingHref = PATHS.business.billing,
  children,
}: DashboardShellProps) {
  const showUpgradeBanner =
    (role === "business_owner" || role === "staff") &&
    (subscriptionAccess === "expired" || subscriptionAccess === "none");

  return (
    <div
      className={cn(
        "flex min-h-screen w-full bg-gradient-to-br from-muted/40 via-background to-muted/30 dark:from-background dark:via-background dark:to-primary/[0.03]",
        layoutVariant === "partner" && "from-background to-muted/20"
      )}
    >
      <Sidebar
        scope={role === "sales_partner" ? "sales" : "business"}
        role={role}
        userEmail={user.email}
        className="sticky top-0 hidden h-screen md:flex"
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          user={user}
          role={role}
          billingPlan={billingPlan}
          sessionKind={sessionKind}
          layoutVariant={layoutVariant}
          settingsHref={settingsHref}
        />
        {showUpgradeBanner ? (
          <div className="border-b border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-950 dark:text-amber-50">
            <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Your subscription has expired. Renew to keep using Medical
                  Smart ERP.
                </span>
              </div>
              <Button size="sm" variant="secondary" asChild>
                <Link href={billingHref}>Upgrade plan</Link>
              </Button>
            </div>
          </div>
        ) : null}
        <main
          className={cn(
            "flex-1 overflow-auto bg-gradient-to-b from-transparent to-muted/10 p-4 dark:to-transparent md:p-6",
            layoutVariant === "partner" && "p-3 md:p-4"
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
