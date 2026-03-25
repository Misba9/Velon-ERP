"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";
import type {
  AnalyticsBundle,
  AnalyticsRange,
} from "@/lib/services/analytics.service";
import { PATHS } from "@/lib/paths";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CategoryChartCard } from "./category-chart";
import { SalesChartCard } from "./sales-chart";
import { StatsCards } from "./stats-cards";
import { TopProductsCard } from "./top-products";

const FILTERS: { id: AnalyticsRange; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "last7", label: "Last 7 days" },
  { id: "last30", label: "Last 30 days" },
];

export function AnalyticsDashboard({
  businessId,
  initial,
  showAdvancedAnalytics,
}: {
  businessId: string | null;
  initial: AnalyticsBundle | null;
  showAdvancedAnalytics: boolean;
}) {
  const [range, setRange] = useState<AnalyticsRange>(initial?.range ?? "last7");
  const [bundle, setBundle] = useState<AnalyticsBundle | null>(initial);
  const [loading, setLoading] = useState(false);

  const refetch = useCallback(
    async (next: AnalyticsRange) => {
      if (!businessId) return;
      setLoading(true);
      try {
        const res = await fetch(`/api/business/analytics?range=${next}`);
        const json = (await res.json()) as AnalyticsBundle | { error?: string };
        if (res.ok && json && "stats" in json) {
          setBundle(json as AnalyticsBundle);
        }
      } finally {
        setLoading(false);
      }
    },
    [businessId]
  );

  const onRangeChange = (next: AnalyticsRange) => {
    setRange(next);
    void refetch(next);
  };

  useEffect(() => {
    if (!businessId) return;
    const supabase = createClient();
    const channel = supabase
      .channel(`analytics-${businessId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "invoices",
          filter: `business_id=eq.${businessId}`,
        },
        () => {
          void refetch(range);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "inventory_batches",
          filter: `business_id=eq.${businessId}`,
        },
        () => {
          void refetch(range);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "invoice_items",
          filter: `business_id=eq.${businessId}`,
        },
        () => {
          void refetch(range);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [businessId, range, refetch]);

  const stats = bundle?.stats ?? null;
  const salesChart = bundle?.salesChart ?? [];
  const topProducts = bundle?.topProducts ?? [];
  const category = bundle?.categoryDistribution ?? [];

  const rangeLabel =
    range === "today"
      ? "today"
      : range === "last7"
        ? "the last 7 days"
        : "the last 30 days";

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <p className="min-h-[1.25rem] text-sm text-muted-foreground" aria-live="polite">
          {loading ? "Syncing latest data…" : ""}
        </p>
        <div className="flex flex-wrap gap-2 rounded-lg border border-border/60 bg-muted/20 p-1">
          {FILTERS.map((f) => (
            <Button
              key={f.id}
              type="button"
              variant={range === f.id ? "default" : "ghost"}
              size="sm"
              className={cn("shrink-0", range === f.id && "shadow-sm")}
              onClick={() => onRangeChange(f.id)}
              disabled={loading || !businessId}
            >
              {f.label}
            </Button>
          ))}
        </div>
      </div>

      <StatsCards
        stats={stats}
        hasBusiness={!!businessId}
        loading={loading}
      />

      {!showAdvancedAnalytics ? (
        <Card className="border-dashed border-primary/25 bg-gradient-to-br from-muted/30 to-card shadow-sm dark:from-muted/10 dark:to-card/80">
          <CardHeader>
            <CardTitle className="text-lg">Advanced analytics</CardTitle>
            <CardDescription>
              Sales trends, top products, and schedule breakdown are included on
              Pro and Premium plans.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="secondary" size="sm">
              <Link href={PATHS.business.billing}>View plans</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <SalesChartCard
            title="Sales over time"
            description={`Posted revenue — ${rangeLabel} (UTC)`}
            data={salesChart}
          />
          <TopProductsCard
            title="Top products"
            description={`Line revenue by product in ${rangeLabel}`}
            data={topProducts}
          />
          <div className="lg:col-span-2">
            <CategoryChartCard
              title="Sales by schedule type"
              description={`Revenue by product schedule type (${rangeLabel})`}
              data={category}
            />
          </div>
        </div>
      )}
    </div>
  );
}
