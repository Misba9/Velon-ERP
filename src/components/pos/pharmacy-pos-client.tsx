"use client";

import { PosCartPanel } from "@/components/pos/pos-cart-panel";
import { PosSearchPanel } from "@/components/pos/pos-search-panel";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { publicEnv } from "@/config/env";
import { validateStockForSale } from "@/lib/services/inventory.service";
import { createClient } from "@/lib/supabase/client";
import type { PosCartLine, PosPaymentLine, PosProductHit } from "@/types/pos";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const GST_RATE = publicEnv.pos.gstPercent;

function initialPayment(): PosPaymentLine {
  return {
    key: crypto.randomUUID(),
    method: "Cash",
    amount: 0,
  };
}

export function PharmacyPosClient() {
  const supabase = useMemo(() => createClient(), []);
  const searchRef = useRef<HTMLInputElement>(null);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [bizLoading, setBizLoading] = useState(true);
  const [cart, setCart] = useState<PosCartLine[]>([]);
  const [payments, setPayments] = useState<PosPaymentLine[]>([
    initialPayment(),
  ]);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [lastInvoiceId, setLastInvoiceId] = useState<string | null>(null);
  const [panelKey, setPanelKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setBizLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user?.id) {
        if (!cancelled) {
          setBusinessId(null);
          setBizLoading(false);
        }
        return;
      }
      const { data, error } = await supabase
        .from("users")
        .select("business_id")
        .eq("id", user.id)
        .maybeSingle();
      if (cancelled) return;
      if (error) {
        setCheckoutError(error.message);
        setBizLoading(false);
        return;
      }
      setBusinessId((data?.business_id as string | null) ?? null);
      setBizLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA" &&
        document.activeElement?.tagName !== "SELECT"
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === "F9") {
        const btn = document.querySelector<HTMLButtonElement>(
          "[data-pos-checkout]"
        );
        if (btn && !btn.disabled) {
          e.preventDefault();
          btn.click();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const addProduct = useCallback((hit: PosProductHit) => {
    setCheckoutError(null);
    setCart((c) => {
      const i = c.findIndex((l) => l.productId === hit.id);
      if (i >= 0) {
        const next = [...c];
        next[i] = { ...next[i], quantity: next[i].quantity + 1 };
        return next;
      }
      return [
        ...c,
        {
          key: crypto.randomUUID(),
          productId: hit.id,
          name: hit.name,
          quantity: 1,
          unitPrice:
            hit.suggestedPrice > 0 ? hit.suggestedPrice : 0,
        },
      ];
    });
    searchRef.current?.focus();
  }, []);

  const handleCheckout = useCallback(async () => {
    if (!businessId || cart.length === 0) return;
    setCheckoutLoading(true);
    setCheckoutError(null);
    try {
      const validation = await validateStockForSale(
        supabase,
        businessId,
        cart.map((l) => ({
          productId: l.productId,
          quantity: l.quantity,
        }))
      );
      if (!validation.ok) {
        setCheckoutError(
          validation.errors.map((e) => e.message).join(" ")
        );
        return;
      }

      const { data, error } = await supabase.rpc("create_pos_invoice", {
        p_business_id: businessId,
        p_customer_id: null,
        p_lines: cart.map((l) => ({
          product_id: l.productId,
          quantity: l.quantity,
          price: l.unitPrice,
        })),
        p_payments: payments.map((p) => ({
          method: p.method,
          amount: p.amount,
        })),
        p_gst_rate_percent: GST_RATE,
      });
      if (error) throw error;
      const invId = data as string;
      setLastInvoiceId(invId);
      setCart([]);
      setPayments([initialPayment()]);
      setPanelKey((k) => k + 1);
    } catch (e) {
      setCheckoutError(
        e instanceof Error ? e.message : "Checkout failed"
      );
    } finally {
      setCheckoutLoading(false);
    }
  }, [businessId, cart, payments, supabase]);

  if (bizLoading) {
    return (
      <p className="text-sm text-muted-foreground">Loading workspace…</p>
    );
  }

  if (!businessId) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Pharmacy POS</CardTitle>
          <CardDescription>
            Link your user to a business (<code className="rounded bg-muted px-1">users.business_id</code>)
            to record sales and deduct stock.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-4 pb-8">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
            Pharmacy POS
          </h1>
          <p className="text-sm text-muted-foreground">
            Search by name or barcode, build the cart, then complete sale.
            Stock is deducted automatically (FIFO) when the invoice is posted.
            GST: {GST_RATE}% on subtotal.
          </p>
        </div>
        <p className="text-xs text-muted-foreground">
          <kbd className="rounded border bg-muted px-1.5 py-0.5">/</kbd> search ·{" "}
          <kbd className="rounded border bg-muted px-1.5 py-0.5">F9</kbd> pay
        </p>
      </div>

      {checkoutError ? (
        <div
          className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          {checkoutError}
        </div>
      ) : null}

      <div className="grid min-h-[min(70vh,640px)] grid-cols-1 gap-4 lg:grid-cols-[1fr_minmax(320px,420px)]">
        <PosSearchPanel
          key={panelKey}
          businessId={businessId}
          inputRef={searchRef}
          onAddProduct={addProduct}
        />
        <PosCartPanel
          cart={cart}
          setCart={setCart}
          gstRatePercent={GST_RATE}
          payments={payments}
          setPayments={setPayments}
          onCheckout={handleCheckout}
          checkoutLoading={checkoutLoading}
          lastInvoiceId={lastInvoiceId}
          onDismissSuccess={() => setLastInvoiceId(null)}
        />
      </div>
    </div>
  );
}
