"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PLAN_LABELS, type BillingPlan } from "@/lib/billing/plans";
import { PRICING_TIERS } from "@/lib/billing/pricing-config";
import { PATHS } from "@/lib/paths";
import { createClient } from "@/lib/supabase/client";
import { Check } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { useCallback, useState } from "react";

export function PricingPlanCheckout() {
  const router = useRouter();
  const [busy, setBusy] = useState<BillingPlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [businessName, setBusinessName] = useState("");

  const startPlan = useCallback(
    async (plan: BillingPlan) => {
      setError(null);
      setBusy(plan);
      try {
        const supabase = createClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session) {
          const next = encodeURIComponent(PATHS.marketing.pricing);
          router.push(`${PATHS.business.login}?next=${next}`);
          setBusy(null);
          return;
        }

        const res = await fetch("/api/razorpay/create-order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            plan,
            ...(businessName.trim() ? { businessName: businessName.trim() } : {}),
          }),
        });
        const data = (await res.json()) as {
          error?: string;
          order_id?: string;
          key_id?: string;
          amount?: number;
          currency?: string;
        };
        if (!res.ok) {
          setError(data.error ?? "Could not start payment");
          setBusy(null);
          return;
        }
        if (!data.order_id || !data.key_id || data.amount == null) {
          setError("Invalid response from server");
          setBusy(null);
          return;
        }
        const Rzp = window.Razorpay;
        if (!Rzp) {
          setError("Razorpay script not loaded. Refresh and try again.");
          setBusy(null);
          return;
        }
        const rzp = new Rzp({
          key: data.key_id,
          amount: data.amount,
          currency: data.currency ?? "INR",
          order_id: data.order_id,
          name: "Velon ERP",
          description: `${PLAN_LABELS[plan]} plan`,
          theme: { color: "#2563eb" },
          handler: async (response) => {
            try {
              const v = await fetch("/api/razorpay/verify", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_signature: response.razorpay_signature,
                }),
              });
              const j = (await v.json()) as {
                error?: string;
                ok?: boolean;
                redirect?: string;
              };
              if (!v.ok) {
                setError(j.error ?? "Verification failed");
                setBusy(null);
                return;
              }
              router.push(j.redirect ?? PATHS.business.dashboard);
              router.refresh();
            } finally {
              setBusy(null);
            }
          },
          modal: {
            ondismiss() {
              setBusy(null);
            },
          },
        });
        rzp.open();
      } catch {
        setError("Network error");
        setBusy(null);
      }
    },
    [router, businessName]
  );

  return (
    <>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="lazyOnload"
      />
      <div className="grid gap-8 lg:grid-cols-3">
        {PRICING_TIERS.map((t) => (
          <Card
            key={t.plan}
            className={
              t.highlight
                ? "relative border-primary/50 bg-primary/[0.03] shadow-lg ring-1 ring-primary/20"
                : "border-border/80 bg-card/60 shadow-sm"
            }
          >
            {t.highlight ? (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-0.5 text-xs font-medium text-primary-foreground">
                Popular
              </div>
            ) : null}
            <CardHeader>
              <CardTitle className="text-xl">{t.name}</CardTitle>
              <CardDescription>{t.blurb}</CardDescription>
              <p className="pt-4 text-3xl font-bold tracking-tight">
                {t.priceLabel}
              </p>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 text-sm">
                {t.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
            <CardFooter>
              <div className="flex w-full flex-col gap-3">
                <div className="grid gap-2">
                  <Label htmlFor={`biz-${t.plan}`} className="text-xs">
                    Business name (optional)
                  </Label>
                  <Input
                    id={`biz-${t.plan}`}
                    placeholder="Used when creating your workspace"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    autoComplete="organization"
                  />
                </div>
                <Button
                  className="w-full"
                  variant={t.highlight ? "default" : "outline"}
                  disabled={busy !== null}
                  onClick={() => void startPlan(t.plan)}
                >
                  {busy === t.plan ? "Opening checkout…" : "Start Plan"}
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  New here?{" "}
                  <Link
                    href={`${PATHS.business.signup}?checkout=1`}
                    className="font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Create account
                  </Link>{" "}
                  first, then pay.
                </p>
              </div>
            </CardFooter>
          </Card>
        ))}
      </div>
      {error ? (
        <p className="mt-6 text-center text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </>
  );
}
