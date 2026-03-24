"use client";

import type {
  ExpiryRiskItem,
  PharmacyAiInsights,
  RestockSuggestion,
} from "@/lib/insights/pharmacy-insights";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { GradientCard } from "@/components/ui/gradient-card";
import {
  AlertTriangle,
  Lightbulb,
  LineChart,
  PackagePlus,
  Sparkles,
} from "lucide-react";

const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

function RestockTable({ rows }: { rows: RestockSuggestion[] }) {
  if (rows.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        No restock suggestions right now. Sales velocity and stock levels look
        balanced for your catalog.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border/50 dark:border-border/40">
      <table className="w-full min-w-[520px] text-left text-sm">
        <thead className="border-b border-border/50 bg-muted/40 text-xs font-medium text-muted-foreground dark:bg-muted/20">
          <tr>
            <th className="px-3 py-2">Product</th>
            <th className="px-3 py-2 text-right">Sold (30d)</th>
            <th className="px-3 py-2 text-right">On hand</th>
            <th className="px-3 py-2 text-right">Suggest Qty</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/40">
          {rows.map((r) => (
            <tr key={r.productId} className="bg-card/30">
              <td className="px-3 py-2">
                <div className="font-medium">{r.productName}</div>
                <div className="text-xs text-muted-foreground">{r.rationale}</div>
              </td>
              <td className="px-3 py-2 text-right tabular-nums">
                {Math.round(r.unitsSold30d)}
              </td>
              <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">
                {Math.round(r.onHand)}
              </td>
              <td className="px-3 py-2 text-right">
                <Badge variant="secondary" className="tabular-nums">
                  +{Math.round(r.suggestedQty)}
                </Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ExpiryList({ rows }: { rows: ExpiryRiskItem[] }) {
  if (rows.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        No batches expiring in the next 90 days with remaining quantity.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {rows.map((r, i) => (
        <li
          key={`${r.productId}-${r.batchNo}-${r.expiryDate}`}
          className="animate-in fade-in slide-in-from-left-2 fill-mode-both rounded-xl border border-border/50 bg-muted/10 p-3 duration-300 motion-reduce:animate-none dark:border-border/40 dark:bg-muted/5"
          style={{ animationDelay: `${i * 40}ms` }}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-medium">{r.productName}</p>
              <p className="text-xs text-muted-foreground">
                Batch {r.batchNo} · expires {r.expiryDate} ·{" "}
                <span
                  className={
                    r.daysLeft <= 14
                      ? "font-medium text-amber-800 dark:text-amber-200"
                      : ""
                  }
                >
                  {r.daysLeft <= 0
                    ? "Expired"
                    : `${r.daysLeft} day${r.daysLeft === 1 ? "" : "s"} left`}
                </span>
                {" · "}
                {Math.round(r.quantity)} units
              </p>
            </div>
            <Badge
              variant={r.daysLeft <= 30 ? "warning" : "outline"}
              className="shrink-0"
            >
              ~{r.suggestedDiscountPct}% off
            </Badge>
          </div>
          <p className="mt-2 flex items-start gap-2 text-xs text-muted-foreground">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
            {r.message}
            {r.sellingPrice > 0 ? (
              <span className="block w-full sm:inline sm:pl-1">
                List: {inr(r.sellingPrice)}
              </span>
            ) : null}
          </p>
        </li>
      ))}
    </ul>
  );
}

export function DashboardInsightsPanel({
  insights,
}: {
  insights: PharmacyAiInsights;
}) {
  return (
    <section className="animate-in fade-in slide-in-from-bottom-3 space-y-4 duration-500 motion-reduce:animate-none">
      <div className="flex flex-wrap items-center gap-2">
        <Sparkles className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-semibold tracking-tight">Smart insights</h2>
        <Badge variant="outline" className="text-[10px] font-normal">
          Rules-based (no ML)
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <GradientCard accent="violet" delay={0.06} className="lg:col-span-1">
          <Card className="border-0 bg-transparent shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Lightbulb className="h-4 w-4 text-amber-500" />
                Narrative
              </CardTitle>
              <CardDescription>
                Quick reads from your last 7–30 days of posted sales.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 text-sm leading-relaxed">
                {insights.textInsights.map((line, i) => (
                  <li
                    key={i}
                    className="flex animate-in fade-in slide-in-from-left-1 gap-2 fill-mode-both duration-300 motion-reduce:animate-none"
                    style={{ animationDelay: `${100 + i * 50}ms` }}
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/70" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </GradientCard>

        <GradientCard accent="primary" delay={0.12} className="lg:col-span-2">
          <Card className="border-0 bg-transparent shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <LineChart className="h-4 w-4 text-primary" />
                Demand & restock
              </CardTitle>
              <CardDescription>
                Last 30 days unit sales vs on-hand stock. Suggested quantity is a
                planning hint (≈3 weeks cover or reorder rules), not a purchase
                order.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RestockTable rows={insights.restock} />
            </CardContent>
          </Card>
        </GradientCard>
      </div>

      <GradientCard accent="amber" delay={0.18}>
        <Card className="border-0 bg-transparent shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <PackagePlus className="h-4 w-4 text-amber-600" />
              Expiry risk
            </CardTitle>
            <CardDescription>
              Batches with stock expiring within 90 days. Discount % is a simple
              heuristic to clear risk faster.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ExpiryList rows={insights.expiryRisks} />
          </CardContent>
        </Card>
      </GradientCard>
    </section>
  );
}
