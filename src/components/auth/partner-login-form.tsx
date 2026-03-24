"use client";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ROLE_ROUTES } from "@/lib/config/routes";
import { PATHS } from "@/lib/paths";
import { ensureProfileForAuthUser } from "@/lib/supabase/profile";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

export function PartnerLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const profileMissing = searchParams?.get("profileMissing") === "1";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const isDev = process.env.NODE_ENV === "development";

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (isDev) {
      const res = await fetch("/api/auth/dev/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      setLoading(false);
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        setError(j.error ?? "Sign in failed");
        return;
      }
      const j = (await res.json()) as { role?: string };
      const role = j.role as "sales_partner" | undefined;
      if (role !== "sales_partner") {
        setError("Use the business login for this account.");
        return;
      }
      console.log("User Role:", "sales_partner");
      router.replace(ROLE_ROUTES.sales_partner);
      return;
    }

    const supabase = createClient();
    const { data: signInData, error: signError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (signError) {
      setLoading(false);
      setError(signError?.message ?? "Sign in failed");
      return;
    }

    if (!signInData.user) {
      setLoading(false);
      setError("Could not load authenticated user");
      return;
    }

    const profile = await ensureProfileForAuthUser(supabase, signInData.user, {
      role: "sales_partner",
    });
    if (!profile) {
      setLoading(false);
      setError("Profile not found. Please contact support");
      return;
    }

    if (profile.role !== "sales_partner") {
      await supabase.auth.signOut();
      setLoading(false);
      setError("This login is for sales partners only. Use the business sign-in.");
      return;
    }

    // Redirect only after profile is loaded and role is confirmed.
    setLoading(false);
    router.replace(ROLE_ROUTES.sales_partner);
  }

  return (
    <Card className="w-full max-w-md border-0 shadow-lg sm:border">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl font-semibold tracking-tight">
          Sales Partner Login
        </CardTitle>
        <CardDescription>
          Lightweight portal for leads and earnings — no subscription required.
        </CardDescription>
      </CardHeader>
      <form onSubmit={onSubmit}>
        <CardContent className="grid gap-4">
          {profileMissing ? (
            <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              Profile not found. Please contact support.
            </p>
          ) : null}
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
          {isDev ? (
            <p className="rounded-md border border-dashed border-primary/40 bg-primary/5 px-3 py-2 text-xs text-muted-foreground">
              Dev mock: <code className="text-[11px]">partner@test.com</code> /
              <code className="text-[11px]">123456</code>
            </p>
          ) : null}
          <div className="grid gap-2">
            <Label htmlFor="p-email">Email</Label>
            <Input
              id="p-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="partner@example.com"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="p-password">Password</Label>
            <Input
              id="p-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-4">
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Signing in…" : "Sign in"}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            No account?{" "}
            <Link href={PATHS.sales.signup} className="text-primary underline-offset-4 hover:underline">
              Create partner account
            </Link>
          </p>
          <p className="text-center text-sm text-muted-foreground">
            Business account?{" "}
            <Link href={PATHS.business.login} className="text-primary underline-offset-4 hover:underline">
              Business sign in
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
