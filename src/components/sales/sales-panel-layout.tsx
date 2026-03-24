"use client";

import {
  AuthFallbackCard,
  AuthLoadingSkeleton,
} from "@/components/layout/auth-feedback";
import { ROLE_ROUTES } from "@/lib/config/routes";
import { PATHS } from "@/lib/paths";
import { useAuth } from "@/hooks/useAuth";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

export function SalesPanelLayout({ children }: { children: React.ReactNode }) {
  const { session, loading, role, error } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const isPublicRoute =
    pathname === PATHS.sales.login || pathname === PATHS.sales.signup;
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
          error
            ? `Authentication error: ${error}`
            : "Please sign in with a sales partner account to continue."
        }
        primaryActionLabel="Go to Sales Login"
        onPrimaryAction={() => router.replace(PATHS.sales.login)}
      />
    );
  }

  return <>{children}</>;
}
