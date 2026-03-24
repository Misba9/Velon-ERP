"use client";

import {
  AuthFallbackCard,
  AuthLoadingSkeleton,
} from "@/components/layout/auth-feedback";
import { AdminDashboardShell } from "@/components/layout/admin-dashboard-shell";
import { ADMIN_TOKEN_STORAGE_KEY } from "@/lib/admin-auth/storage";
import { PATHS } from "@/lib/paths";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname() ?? "";
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (path === PATHS.admin.login) {
      setLoading(false);
      setEmail(null);
      return;
    }

    let cancelled = false;
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY)
        : null;

    if (!token) {
      router.replace(PATHS.admin.login);
      setError("Admin session not found");
      setLoading(false);
      return;
    }

    void fetch("/api/auth/admin/verify", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (cancelled) return;
        if (!res.ok) {
          localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
          setError("Session expired. Please sign in again.");
          router.replace(PATHS.admin.login);
          return;
        }
        const j = (await res.json()) as { email?: string };
        setEmail(j.email ?? null);
        setError(null);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        if (typeof window !== "undefined") {
          localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
        }
        setError("Could not verify admin session.");
        router.replace(PATHS.admin.login);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [path, router]);

  if (path === PATHS.admin.login) {
    return <>{children}</>;
  }

  if (loading || !email) {
    if (!loading && !email && error) {
      return (
        <AuthFallbackCard
          title="Admin authentication required"
          message={error}
          primaryActionLabel="Go to Admin Login"
          onPrimaryAction={() => router.replace(PATHS.admin.login)}
        />
      );
    }
    return <AuthLoadingSkeleton />;
  }

  if (!email) {
    return (
      <AuthFallbackCard
        title="Admin authentication required"
        message="Please sign in to continue."
        primaryActionLabel="Go to Admin Login"
        onPrimaryAction={() => router.replace(PATHS.admin.login)}
      />
    );
  }

  return <AdminDashboardShell email={email}>{children}</AdminDashboardShell>;
}
