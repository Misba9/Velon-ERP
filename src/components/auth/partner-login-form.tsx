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

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const emailNorm = email.trim().toLowerCase();
    if (!emailNorm || !password) {
      setLoading(false);
      setError("Invalid email or password");
      return;
    }

    const supabase = createClient();
    const { data: signInData, error: signError } =
      await supabase.auth.signInWithPassword({
        email: emailNorm,
        password,
      });
    if (signError) {
      console.log("Login error:", signError);
    }
    if (signError || !signInData.user) {
      if (!signError && !signInData.user) {
        console.log("Login error:", new Error("No user returned after sign-in"));
      }
      setLoading(false);
      setError("Invalid email or password");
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

    setLoading(false);
    router.replace(ROLE_ROUTES.sales_partner);
    router.refresh();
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
