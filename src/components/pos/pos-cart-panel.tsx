"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  POS_PAYMENT_METHODS,
  posTotals,
} from "@/lib/pos-utils";
import type { PosCartLine, PosPaymentLine } from "@/types/pos";
import { Minus, Plus, Receipt, Trash2 } from "lucide-react";
import { useEffect } from "react";

export function PosCartPanel({
  cart,
  setCart,
  gstRatePercent,
  payments,
  setPayments,
  onCheckout,
  checkoutLoading,
  lastInvoiceId,
  onDismissSuccess,
}: {
  cart: PosCartLine[];
  setCart: React.Dispatch<React.SetStateAction<PosCartLine[]>>;
  gstRatePercent: number;
  payments: PosPaymentLine[];
  setPayments: React.Dispatch<React.SetStateAction<PosPaymentLine[]>>;
  onCheckout: () => void;
  checkoutLoading: boolean;
  lastInvoiceId: string | null;
  onDismissSuccess: () => void;
}) {
  const { subtotal, gst, total } = posTotals(cart, gstRatePercent);

  useEffect(() => {
    if (payments.length !== 1) return;
    setPayments((prev) => {
      if (prev.length !== 1) return prev;
      const p0 = prev[0];
      if (Math.abs(p0.amount - total) < 0.001) return prev;
      return [{ ...p0, amount: total }];
    });
  }, [total, payments.length, setPayments]);

  const paySum = payments.reduce((s, p) => s + Number(p.amount), 0);
  const payOk = Math.abs(paySum - total) < 0.02;

  function updateLine(key: string, patch: Partial<PosCartLine>) {
    setCart((c) =>
      c.map((line) => (line.key === key ? { ...line, ...patch } : line))
    );
  }

  function removeLine(key: string) {
    setCart((c) => c.filter((l) => l.key !== key));
  }

  function addSplit() {
    setPayments((p) => [
      ...p,
      {
        key: crypto.randomUUID(),
        method: "Card",
        amount: 0,
      },
    ]);
  }

  function removePayment(key: string) {
    setPayments((p) => (p.length <= 1 ? p : p.filter((x) => x.key !== key)));
  }

  return (
    <div className="flex min-h-0 flex-[1.2] flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm lg:max-w-xl lg:flex-none">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">Cart</h2>
        <Badge variant="secondary">{cart.length} line(s)</Badge>
      </div>

      {lastInvoiceId ? (
        <div className="flex flex-col gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          <span className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-2">
            <span className="flex items-center gap-2 font-medium">
              <Receipt className="h-4 w-4 text-emerald-700 dark:text-emerald-300" />
              Invoice saved
            </span>
            <span className="font-mono text-xs text-muted-foreground">
              {lastInvoiceId}
            </span>
            <span className="text-xs text-muted-foreground">
              Stock deducted (FIFO).
            </span>
          </span>
          <Button type="button" size="sm" variant="outline" onClick={onDismissSuccess}>
            New sale
          </Button>
        </div>
      ) : null}

      <div className="min-h-[160px] flex-1 overflow-y-auto rounded-md border">
        {cart.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted-foreground">
            Add medicines from the search panel.
          </p>
        ) : (
          <ul className="divide-y">
            {cart.map((line) => (
              <li
                key={line.key}
                className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{line.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Line ₹
                    {(line.quantity * line.unitPrice).toFixed(2)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center rounded-md border">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 shrink-0"
                      aria-label="Decrease quantity"
                      onClick={() =>
                        updateLine(line.key, {
                          quantity: Math.max(0.01, line.quantity - 1),
                        })
                      }
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                    <Input
                      className="h-9 w-16 border-0 text-center text-sm focus-visible:ring-0"
                      type="number"
                      min={0.01}
                      step="any"
                      value={line.quantity}
                      onChange={(e) =>
                        updateLine(line.key, {
                          quantity: Math.max(
                            0.01,
                            Number(e.target.value) || 0.01
                          ),
                        })
                      }
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 shrink-0"
                      aria-label="Increase quantity"
                      onClick={() =>
                        updateLine(line.key, { quantity: line.quantity + 1 })
                      }
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  <Input
                    className="h-9 w-24"
                    type="number"
                    min={0}
                    step="any"
                    title="Unit price"
                    value={line.unitPrice}
                    onChange={(e) =>
                      updateLine(line.key, {
                        unitPrice: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 text-destructive"
                    aria-label="Remove line"
                    onClick={() => removeLine(line.key)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Separator />

      <div className="space-y-1 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Subtotal</span>
          <span>₹{subtotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">
            GST ({gstRatePercent}%)
          </span>
          <span>₹{gst.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-base font-semibold">
          <span>Total</span>
          <span>₹{total.toFixed(2)}</span>
        </div>
      </div>

      <Separator />

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label className="text-sm font-semibold">Payments</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addSplit}
            disabled={cart.length === 0}
          >
            Split payment
          </Button>
        </div>
        <ul className="space-y-2">
          {payments.map((p) => (
            <li
              key={p.key}
              className="flex flex-col gap-2 sm:flex-row sm:items-end"
            >
              <div className="grid flex-1 gap-1">
                <Label className="text-xs text-muted-foreground">Method</Label>
                <select
                  className="flex h-9 w-full rounded-md border border-input bg-background px-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  value={p.method}
                  onChange={(e) =>
                    setPayments((prev) =>
                      prev.map((x) =>
                        x.key === p.key ? { ...x, method: e.target.value } : x
                      )
                    )
                  }
                >
                  {POS_PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid w-full gap-1 sm:w-32">
                <Label className="text-xs text-muted-foreground">Amount</Label>
                <Input
                  className="h-9"
                  type="number"
                  min={0}
                  step="any"
                  value={p.amount}
                  onChange={(e) =>
                    setPayments((prev) =>
                      prev.map((x) =>
                        x.key === p.key
                          ? {
                              ...x,
                              amount: Math.max(
                                0,
                                Number(e.target.value) || 0
                              ),
                            }
                          : x
                      )
                    )
                  }
                />
              </div>
              {payments.length > 1 ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 shrink-0"
                  onClick={() => removePayment(p.key)}
                  aria-label="Remove payment row"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
        <div
          className={`text-xs ${payOk ? "text-muted-foreground" : "text-destructive"}`}
        >
          Payments: ₹{paySum.toFixed(2)} {payOk ? "✓" : `(need ₹${total.toFixed(2)})`}
        </div>
      </div>

      <Button
        type="button"
        size="lg"
        className="h-12 w-full text-base font-semibold"
        data-pos-checkout
        disabled={
          cart.length === 0 || !payOk || checkoutLoading || total <= 0
        }
        onClick={onCheckout}
      >
        {checkoutLoading ? "Saving…" : "Complete sale & invoice"}
      </Button>
    </div>
  );
}
