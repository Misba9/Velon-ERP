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

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const missingEnv = searchParams?.get("missingEnv") === "1";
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
      if (j.role !== "business_owner") {
        setError("This login is for business owners only.");
        return;
      }
      router.replace(ROLE_ROUTES.business_owner);
      return;
    }

    const supabase = createClient();
    const { data, error: signError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (signError || !data.user) {
      setLoading(false);
      setError(signError?.message ?? "Sign in failed");
      return;
    }
    const authUser = data.user;
    const profile = await ensureProfileForAuthUser(supabase, authUser, {
      role: "business_owner",
    });

    if (!profile) {
      setLoading(false);
      setError("Profile not found. Please contact support");
      return;
    }

    if (profile.role !== "business_owner") {
      await supabase.auth.signOut();
      setLoading(false);
      setError("This login is for business owners only.");
      return;
    }

    if (!profile.businessId) {
      await supabase.auth.signOut();
      setLoading(false);
      setError("Business profile is missing business_id. Please contact support");
      return;
    }

    setLoading(false);
    router.replace(ROLE_ROUTES.business_owner);
  }

  return (
    <Card className="w-full max-w-md border-0 shadow-lg sm:border">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl font-semibold tracking-tight">
          Business Login
        </CardTitle>
        <CardDescription>
          Sign in to Medical Smart ERP. An active subscription is required for
          the business app.
        </CardDescription>
      </CardHeader>
      <form onSubmit={onSubmit}>
        <CardContent className="grid gap-4">
          {missingEnv ? (
            <p className="rounded-md border border-amber-500/50 bg-amber-500/10 px-3 py-2 text-sm text-amber-900 dark:text-amber-100">
              Add{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-xs">
                NEXT_PUBLIC_SUPABASE_URL
              </code>{" "}
              and{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-xs">
                NEXT_PUBLIC_SUPABASE_ANON_KEY
              </code>{" "}
              to <code className="rounded bg-muted px-1 py-0.5 text-xs">.env.local</code>{" "}
              (see <code className="rounded bg-muted px-1 py-0.5 text-xs">env.example</code>
              ), then restart the dev server.
            </p>
          ) : null}
          {isDev ? (
            <p className="rounded-md border border-dashed border-primary/40 bg-primary/5 px-3 py-2 text-xs text-muted-foreground">
              Dev mock: <code className="text-[11px]">owner@test.com</code> /{" "}
              <code className="text-[11px]">123456</code>
            </p>
          ) : null}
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
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@clinic.com"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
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
          <p className="text-center text-sm">
            <Link
              href={PATHS.business.forgotPassword}
              className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Forgot password?
            </Link>
          </p>
          <p className="text-center text-sm text-muted-foreground">
            No account?{" "}
            <Link href={PATHS.business.signup} className="text-primary underline-offset-4 hover:underline">
              Create one
            </Link>
          </p>
          <p className="text-center text-sm text-muted-foreground">
            Sales partner?{" "}
            <Link href={PATHS.sales.login} className="text-primary underline-offset-4 hover:underline">
              Partner sign in
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
