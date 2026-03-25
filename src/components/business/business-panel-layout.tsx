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
import { parseUserRole, type UserRole } from "@/types/roles";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const PUBLIC = new Set<string>([
  PATHS.business.login,
  PATHS.business.signup,
  PATHS.business.forgotPassword,
]);

function normalizePathname(p: string): string {
  if (!p) return "/";
  return p.length > 1 && p.endsWith("/") ? p.slice(0, -1) : p;
}

/** Matches RBAC + routing: business owners and pharmacy staff use the same panel. */
function canAccessBusinessPanel(role: UserRole | null): boolean {
  return role === "business_owner" || role === "staff";
}

type ProfileState =
  | { status: "idle" }
  | { status: "loading" }
  | {
      status: "ready";
      role: UserRole;
      business_id: string | null;
    }
  | { status: "error"; message: string };

export function BusinessPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const path = normalizePathname(pathname ?? "");
  const router = useRouter();
  const supabase = useRef(createClient()).current;
  const { user, session, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<ProfileState>({ status: "idle" });
  const [panel, setPanel] = useState<{
    user: User;
    role: "business_owner" | "staff";
    billingPlan: BillingPlan;
    subscriptionAccess: SubscriptionAccessState | null;
  } | null>(null);
  const [panelLoading, setPanelLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) {
      setProfile({ status: "idle" });
      return;
    }
    let cancelled = false;
    setProfile({ status: "loading" });
    void (async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("role, business_id")
        .eq("id", user.id)
        .maybeSingle();
      if (cancelled) return;
      if (error || !data) {
        setProfile({
          status: "error",
          message: error?.message ?? "Profile not found",
        });
        return;
      }
      setProfile({
        status: "ready",
        role: parseUserRole(data.role),
        business_id: (data.business_id as string | null) ?? null,
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id, supabase]);

  const profilePending =
    Boolean(user?.id) &&
    (profile.status === "idle" || profile.status === "loading");
  const role =
    profile.status === "ready" ? profile.role : null;
  const business_id =
    profile.status === "ready" ? profile.business_id : null;
  const profileError =
    profile.status === "error" ? profile.message : null;

  /** Auth + profile row (RBAC) before routing decisions. */
  const gateLoading = authLoading || profilePending;

  useEffect(() => {
    const isPublic = PUBLIC.has(path);
    const isAuthorized =
      Boolean(session) &&
      profile.status === "ready" &&
      canAccessBusinessPanel(role);

    if (!gateLoading && isPublic && isAuthorized) {
      router.replace(ROLE_ROUTES.business_owner);
      return;
    }

    if (isPublic) {
      setPanel(null);
      setPanelLoading(false);
      return;
    }

    if (gateLoading) {
      setPanelLoading(true);
      return;
    }

    if (!session) {
      router.replace(PATHS.business.login);
      setPanelLoading(false);
      setPanel(null);
      return;
    }

    if (profile.status !== "ready") {
      router.replace(PATHS.business.login);
      setPanelLoading(false);
      setPanel(null);
      return;
    }

    if (!canAccessBusinessPanel(role)) {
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
        role: role === "staff" ? "staff" : "business_owner",
        billingPlan,
        subscriptionAccess,
      });
      setPanelLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [
    authLoading,
    business_id,
    gateLoading,
    path,
    profile.status,
    role,
    router,
    session,
    user,
  ]);

  if (PUBLIC.has(path)) {
    if (session && user && profilePending) {
      return <AuthLoadingSkeleton />;
    }
    return <>{children}</>;
  }

  if (gateLoading || panelLoading || !panel) {
    if (!gateLoading && !session) {
      return (
        <AuthFallbackCard
          title="Sign in required"
          message={
            profileError
              ? `Authentication error: ${profileError}`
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
