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
import {
  ensureProfileForAuthUser,
  getProfileForAuthUser,
} from "@/lib/supabase/profile";
import { getHomePathForRole } from "@/lib/routing";
import { PATHS } from "@/lib/paths";
import { type UserRole } from "@/types/roles";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type SignupFormProps = {
  /** Business staff signup vs free sales partner signup */
  variant?: "business" | "sales";
  /** When set, locks role (e.g. sales partner). */
  defaultRole?: UserRole;
  /** If true (business variant), skip creating a business row — used for pay-first onboarding. */
  skipBusinessCreation?: boolean;
  /** Post-sign-in redirect when session exists (e.g. `/pricing`). */
  redirectPath?: string;
};

export function SignupForm({
  variant = "business",
  skipBusinessCreation = false,
  redirectPath,
}: SignupFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loginHref =
    variant === "sales" ? PATHS.sales.login : PATHS.business.login;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);
    const supabase = createClient();
    const effectiveRole: UserRole =
      variant === "sales"
        ? "sales_partner"
        : "business_owner";
    const { data, error: signError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          role: effectiveRole,
          full_name: fullName,
          phone: phone.trim() || undefined,
        },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    setLoading(false);
    if (signError) {
      setError(signError.message);
      return;
    }

    const signupUser = data.session?.user ?? data.user;
    if (signupUser) {
      let businessId: string | null = null;

      if (variant === "business" && !skipBusinessCreation) {
        const { data: bizRow, error: bizErr } = await supabase
          .from("businesses")
          .insert({
            name: businessName.trim() || `${fullName || email} Business`,
            type: "pharmacy",
            country: "IN",
          })
          .select("id")
          .single();

        if (bizErr || !bizRow?.id) {
          setError(bizErr?.message ?? "Could not create business");
          return;
        }
        businessId = bizRow.id as string;
      }

      const profile = await ensureProfileForAuthUser(supabase, {
        id: signupUser.id,
        email: signupUser.email ?? email,
      }, {
        role: effectiveRole,
        businessId: businessId ?? null,
        fullName,
      });
      if (!profile) {
        setError("Could not create profile");
        return;
      }

      if (data.session?.user) {
        const signedInProfile = await getProfileForAuthUser(supabase, data.session.user);
        if (!signedInProfile) {
          setError("Profile not found. Please contact support");
          return;
        }
        const dest =
          redirectPath ??
          getHomePathForRole(signedInProfile.role);
        router.push(dest);
        router.refresh();
        return;
      }
    }

    setMessage(
      "Check your email to confirm your account before signing in."
    );
  }

  return (
    <Card className="w-full max-w-md border-0 shadow-lg sm:border">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl font-semibold tracking-tight">
          {variant === "sales" ? "Sales partner signup" : "Create account"}
        </CardTitle>
        <CardDescription>
          {variant === "sales"
            ? "Free access — name, phone, and email are stored with your profile."
            : skipBusinessCreation
              ? "After signup you will complete payment on the pricing page, then your business is created automatically."
              : "Your role syncs to the users table (via profiles). Promote to Business Owner in Supabase when needed."}
        </CardDescription>
      </CardHeader>
      <form onSubmit={onSubmit}>
        <CardContent className="grid gap-4">
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
          {message ? (
            <p className="text-sm text-muted-foreground" role="status">
              {message}
            </p>
          ) : null}
          <div className="grid gap-2">
            <Label htmlFor="fullName">Full name</Label>
            <Input
              id="fullName"
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your name"
              required
            />
          </div>
          {variant === "sales" ? (
            <div className="grid gap-2">
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 …"
                required
              />
            </div>
          ) : null}
          {variant === "business" ? (
            <div className="grid gap-2">
              <Label htmlFor="businessName">Business name</Label>
              <Input
                id="businessName"
                autoComplete="organization"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Your pharmacy / clinic name"
                required={!skipBusinessCreation}
              />
            </div>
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
              placeholder="you@example.com"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-4">
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Creating account…" : "Sign up"}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link
              href={loginHref}
              className="text-primary underline-offset-4 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
