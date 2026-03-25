"use client";

import {
  AuthFallbackCard,
  AuthLoadingSkeleton,
} from "@/components/layout/auth-feedback";
import { ROLE_ROUTES } from "@/lib/config/routes";
import { PATHS } from "@/lib/paths";
import { useAuth } from "@/hooks/useAuth";
import { parseUserRole, type UserRole } from "@/types/roles";
import { createClient } from "@/lib/supabase/client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export function SalesPanelLayout({ children }: { children: React.ReactNode }) {
  const { session, loading: authLoading, user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const supabase = useRef(createClient()).current;
  const [role, setRole] = useState<UserRole | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const isPublicRoute =
    pathname === PATHS.sales.login || pathname === PATHS.sales.signup;

  useEffect(() => {
    if (!user?.id) {
      setRole(null);
      setProfileError(null);
      setProfileLoading(false);
      return;
    }
    let cancelled = false;
    setProfileLoading(true);
    void (async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();
      if (cancelled) return;
      if (error || !data) {
        setRole(null);
        setProfileError(error?.message ?? "Profile not found");
      } else {
        setRole(parseUserRole(data.role));
        setProfileError(null);
      }
      setProfileLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id, supabase]);

  /** Until profile row resolves: idle before effect runs, or fetch in flight. */
  const profilePending =
    Boolean(user?.id) &&
    (profileLoading || (role === null && profileError === null));

  const loading = authLoading || profilePending;

  const isAuthorized = Boolean(session) && role === "sales_partner";

  useEffect(() => {
    if (loading) return;
    if (isAuthorized && isPublicRoute) {
      router.replace(ROLE_ROUTES.sales_partner);
      return;
    }
    if (!isAuthorized && !isPublicRoute) {
      router.replace(PATHS.sales.login);
    }
  }, [isAuthorized, isPublicRoute, loading, router]);

  if (loading) {
    return <AuthLoadingSkeleton />;
  }

  if (!isAuthorized && !isPublicRoute) {
    return (
      <AuthFallbackCard
        title="Session required"
        message={
          profileError
            ? `Authentication error: ${profileError}`
            : "Please sign in with a sales partner account to continue."
        }
        primaryActionLabel="Go to Sales Login"
        onPrimaryAction={() => router.replace(PATHS.sales.login)}
      />
    );
  }

  return <>{children}</>;
}
