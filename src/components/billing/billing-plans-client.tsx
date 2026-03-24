"use client";

import { Button } from "@/components/ui/button";
import {
  PLAN_LABELS,
  PLAN_ORDER,
  type BillingPlan,
} from "@/lib/billing/plans";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

type Props = {
  currentPlan: BillingPlan;
  canSubscribe: boolean;
  hasConfiguredCheckout: boolean;
};

const PLAN_BLURBS: Record<BillingPlan, string> = {
  starter: "POS, inventory, and essentials for small teams.",
  pro: "Advanced analytics and higher user limits.",
  premium: "Partner modules and unlimited users.",
};

export function BillingPlansClient({
  currentPlan,
  canSubscribe,
  hasConfiguredCheckout,
}: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState<BillingPlan | null>(null);
  const [error, setError] = useState<string | null>(null);

  const startCheckout = useCallback(
    async (plan: BillingPlan) => {
      setError(null);
      setBusy(plan);
      try {
        const res = await fetch("/api/billing/create-subscription", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ plan }),
        });
        const data = (await res.json()) as {
          error?: string;
          subscriptionId?: string;
          keyId?: string;
        };
        if (!res.ok) {
          setError(data.error ?? "Could not start checkout");
          return;
        }
        if (!data.subscriptionId || !data.keyId) {
          setError("Invalid response from server");
          return;
        }
        const Rzp = window.Razorpay;
        if (!Rzp) {
          setError("Razorpay script not loaded. Refresh and try again.");
          return;
        }
        const rzp = new Rzp({
          key: data.keyId,
          subscription_id: data.subscriptionId,
          name: "Velon ERP",
          description: `${PLAN_LABELS[plan]} plan`,
          theme: { color: "#2563eb" },
          handler() {
            router.refresh();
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
      } finally {
        setBusy(null);
      }
    },
    [router]
  );

  return (
    <>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="lazyOnload"
      />
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      <div className="grid gap-4 md:grid-cols-3">
        {PLAN_ORDER.map((plan) => {
          const isCurrent = plan === currentPlan;
          const loading = busy === plan;
          return (
            <div
              key={plan}
              className="flex flex-col rounded-xl border border-border/80 bg-card p-5 shadow-sm"
            >
              <h3 className="text-lg font-semibold">{PLAN_LABELS[plan]}</h3>
              <p className="mt-2 flex-1 text-sm text-muted-foreground">
                {PLAN_BLURBS[plan]}
              </p>
              {isCurrent ? (
                <p className="mt-4 text-sm font-medium text-primary">
                  Current plan
                </p>
              ) : (
                <Button
                  className="mt-4"
                  disabled={
                    !canSubscribe ||
                    !hasConfiguredCheckout ||
                    loading ||
                    busy !== null
                  }
                  onClick={() => void startCheckout(plan)}
                >
                  {loading ? "Opening…" : "Subscribe"}
                </Button>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
