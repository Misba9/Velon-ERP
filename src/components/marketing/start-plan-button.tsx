"use client";

import { Button } from "@/components/ui/button";
import { PATHS } from "@/lib/paths";
import type { BillingPlan } from "@/lib/billing/plans";
import { useRouter } from "next/router";
import Script from "next/script";
import { useState } from "react";

type CreateOrderResponse = {
  order_id?: string;
  amount?: number;
  currency?: string;
  key_id?: string;
  error?: string;
};

type VerifyResponse = {
  ok?: boolean;
  redirect_to?: string;
  error?: string;
};

type RazorpayCheckoutOptions = {
  key: string;
  amount: number;
  currency: string;
  order_id: string;
  name: string;
  description: string;
  handler: (response: {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
  }) => void | Promise<void>;
  prefill?: { email?: string; name?: string };
  theme?: { color?: string };
  modal?: { ondismiss?: () => void };
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => {
      open: () => void;
    };
  }
}

export function StartPlanButton({ plan }: { plan: BillingPlan }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startPlan = async () => {
    setError(null);
    setLoading(true);
    try {
      const orderRes = await fetch("/api/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const orderData = (await orderRes.json()) as CreateOrderResponse;

      if (!orderRes.ok || !orderData.order_id || !orderData.key_id) {
        if (orderRes.status === 401) {
          router.push(PATHS.business.signup);
          return;
        }
        setError(orderData.error ?? "Unable to start payment");
        return;
      }

      const Razorpay = window.Razorpay;
      if (!Razorpay) {
        setError("Razorpay checkout is not loaded. Refresh and try again.");
        return;
      }

      const rzp = new Razorpay({
        key: orderData.key_id,
        amount: orderData.amount ?? 0,
        currency: orderData.currency ?? "INR",
        order_id: orderData.order_id,
        name: "Velon ERP",
        description: `${plan.toUpperCase()} plan subscription`,
        theme: { color: "#2563eb" },
        handler: async (payment) => {
          const verifyRes = await fetch("/api/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              plan,
              razorpay_payment_id: payment.razorpay_payment_id,
              razorpay_order_id: payment.razorpay_order_id,
              razorpay_signature: payment.razorpay_signature,
            }),
          });
          const verifyData = (await verifyRes.json()) as VerifyResponse;
          if (!verifyRes.ok || !verifyData.ok) {
            setError(verifyData.error ?? "Payment verification failed");
            return;
          }
          router.push(verifyData.redirect_to ?? PATHS.business.dashboard);
        },
        modal: {
          ondismiss: () => setLoading(false),
        },
      });

      rzp.open();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      <div className="flex w-full flex-col gap-2">
        <Button className="w-full" onClick={() => void startPlan()} disabled={loading}>
          {loading ? "Processing..." : "Start Plan"}
        </Button>
        {error ? (
          <p className="text-xs text-destructive" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </>
  );
}
