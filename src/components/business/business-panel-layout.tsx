"use client";

import {
  AuthFallbackCard,
  AuthLoadingSkeleton,
} from "@/components/layout/auth-feedback";
import { ROLE_ROUTES } from "@/lib/config/routes";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { useAuth } from "@/hooks/useAuth";
import { getSubscriptionAccessState } from "@/lib/auth/subscription-access";
import type { SubscriptionAccessState } from "@/lib/auth/subscription-access";
import { getEffectiveBillingPlan } from "@/lib/billing/effective-plan";
import type { BillingPlan } from "@/lib/billing/plans";
import { PATHS } from "@/lib/paths";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const PUBLIC = new Set<string>([
  PATHS.business.login,
  PATHS.business.signup,
  PATHS.business.forgotPassword,
]);

export function BusinessPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const path = pathname ?? "";
  const router = useRouter();
  const supabase = useRef(createClient()).current;
  const { user, session, loading, role, business_id, error } = useAuth();
  const [panel, setPanel] = useState<{
    user: User;
    role: "business_owner";
    billingPlan: BillingPlan;
    subscriptionAccess: SubscriptionAccessState | null;
  } | null>(null);
  const [panelLoading, setPanelLoading] = useState(true);

  useEffect(() => {
    const isPublic = PUBLIC.has(path);
    const isAuthorized = Boolean(session) && role === "business_owner";

    if (!loading && isPublic && isAuthorized) {
      router.replace(ROLE_ROUTES.business_owner);
      return;
    }

    if (isPublic) {
      setPanel(null);
      setPanelLoading(false);
      return;
    }

    if (loading) {
      setPanelLoading(true);
      return;
    }

    if (!session) {
      router.replace(PATHS.business.login);
      setPanelLoading(false);
      setPanel(null);
      return;
    }

    if (role !== "business_owner") {
      router.replace(PATHS.business.login);
      setPanelLoading(false);
      setPanel(null);
      return;
    }

    if (!user) {
      setPanelLoading(false);
      setPanel(null);
      return;
    }

    let cancelled = false;
    setPanelLoading(true);

    void (async () => {
      const [billingPlan, subscriptionAccess] = await Promise.all([
        getEffectiveBillingPlan(supabase, business_id),
        getSubscriptionAccessState(supabase, business_id),
      ]);
      if (cancelled) return;
      setPanel({
        user,
        role: "business_owner",
        billingPlan,
        subscriptionAccess,
      });
      setPanelLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [business_id, loading, path, role, router, session, user]);

  if (PUBLIC.has(path)) {
    return <>{children}</>;
  }

  if (loading || panelLoading || !panel) {
    if (!loading && !session) {
      return (
        <AuthFallbackCard
          title="Sign in required"
          message={
            error
              ? `Authentication error: ${error}`
              : "Please sign in with your business owner account to continue."
          }
          primaryActionLabel="Go to Business Login"
          onPrimaryAction={() => router.replace(PATHS.business.login)}
        />
      );
    }
    return <AuthLoadingSkeleton />;
  }

  return (
    <DashboardShell
      user={panel.user}
      role={panel.role}
      billingPlan={panel.billingPlan}
      subscriptionAccess={panel.subscriptionAccess}
      sessionKind="supabase"
      settingsHref={PATHS.business.settings}
    >
      {children}
    </DashboardShell>
  );
}
