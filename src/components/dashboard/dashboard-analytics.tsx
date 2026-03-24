"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type {
  SalesPoint,
  TopMedicine,
} from "@/lib/supabase/dashboard-data";
import { cn } from "@/lib/utils";
import Link from "next/link";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const currency = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

const tooltipBox =
  "rounded-xl border border-border/50 bg-popover/95 px-3 py-2.5 text-sm shadow-xl shadow-black/5 backdrop-blur-md dark:shadow-black/40";

export function SalesOverTimeChart({ data }: { data: SalesPoint[] }) {
  const hasData = data.some((d) => d.revenue > 0);

  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 12, right: 12, left: -8, bottom: 0 }}
        >
          <defs>
            <linearGradient id="salesAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor="hsl(var(--chart-1) / 0.55)"
              />
              <stop
                offset="45%"
                stopColor="hsl(var(--chart-1) / 0.15)"
              />
              <stop
                offset="100%"
                stopColor="hsl(var(--chart-1) / 0)"
              />
            </linearGradient>
            <linearGradient id="salesStrokeGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="hsl(var(--chart-1))" />
              <stop offset="100%" stopColor="hsl(var(--chart-2))" />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 6"
            vertical={false}
            stroke="hsl(var(--chart-grid) / 0.45)"
          />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
            tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
            tickMargin={8}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
            tickFormatter={(v) =>
              v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`
            }
            width={48}
          />
          <Tooltip
            cursor={{
              stroke: "hsl(var(--primary) / 0.35)",
              strokeWidth: 1,
              strokeDasharray: "4 4",
            }}
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              const v = Number(payload[0].value);
              return (
                <div className={tooltipBox}>
                  <p className="text-xs font-medium text-muted-foreground">
                    {label}
                  </p>
                  <p className="mt-0.5 text-base font-semibold tabular-nums text-foreground">
                    {currency(v)}
                  </p>
                </div>
              );
            }}
          />
          <Area
            type="monotone"
            dataKey="revenue"
            stroke="url(#salesStrokeGrad)"
            strokeWidth={2.5}
            fill="url(#salesAreaGrad)"
            connectNulls
            isAnimationActive={hasData}
            animationDuration={1100}
            animationEasing="ease-out"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TopMedicinesChart({ data }: { data: TopMedicine[] }) {
  const chartData = [...data]
    .reverse()
    .map((d) => ({
      ...d,
      nameShort:
        d.name.length > 22 ? `${d.name.slice(0, 20)}…` : d.name,
    }));

  return (
    <div className="h-[min(360px,50vh)] w-full min-h-[240px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 8, right: 16, left: 8, bottom: 8 }}
        >
          <defs>
            <linearGradient id="barGrad" x1="0" y1="0" x2="1" y2="0">
              <stop
                offset="0%"
                stopColor="hsl(var(--chart-2))"
                stopOpacity={0.95}
              />
              <stop
                offset="100%"
                stopColor="hsl(var(--chart-1))"
                stopOpacity={0.9}
              />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 6"
            horizontal={false}
            stroke="hsl(var(--chart-grid) / 0.45)"
          />
          <XAxis
            type="number"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
            tickFormatter={(v) =>
              v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`
            }
          />
          <YAxis
            type="category"
            dataKey="nameShort"
            width={100}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
          />
          <Tooltip
            cursor={{ fill: "hsl(var(--muted) / 0.35)" }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const row = payload[0].payload as TopMedicine & {
                nameShort: string;
              };
              return (
                <div className={`${tooltipBox} max-w-xs`}>
                  <p className="font-medium leading-snug">{row.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Revenue {currency(row.revenue)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Units {Number(row.units).toLocaleString()}
                  </p>
                </div>
              );
            }}
          />
          <Bar
            dataKey="revenue"
            fill="url(#barGrad)"
            radius={[0, 8, 8, 0]}
            maxBarSize={32}
            animationDuration={900}
            animationEasing="ease-out"
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DashboardAnalyticsSection({
  salesOverTime,
  topMedicines,
  showAdvancedAnalytics = true,
}: {
  salesOverTime: SalesPoint[];
  topMedicines: TopMedicine[];
  showAdvancedAnalytics?: boolean;
}) {
  if (!showAdvancedAnalytics) {
    return (
      <div
        className={cn(
          "animate-in fade-in slide-in-from-bottom-2 duration-500 motion-reduce:animate-none"
        )}
      >
        <Card className="border-dashed border-primary/25 bg-gradient-to-br from-muted/30 to-card shadow-sm dark:from-muted/10 dark:to-card/80">
          <CardHeader>
            <CardTitle className="text-lg">Advanced analytics</CardTitle>
            <CardDescription>
              Sales-over-time and top-medicines charts are included on the Pro and
              Premium plans.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="secondary" size="sm">
              <Link href="/billing">View plans</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div
        className="animate-in fade-in slide-in-from-bottom-4 fill-mode-both duration-500 motion-reduce:animate-none"
        style={{ animationDelay: "80ms" }}
      >
        <Card className="overflow-hidden border-border/50 bg-gradient-to-b from-card to-card/80 shadow-md dark:border-border/40 dark:from-card/90 dark:to-card/60 dark:shadow-lg dark:shadow-black/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Sales over time</CardTitle>
            <CardDescription>
              Posted invoice revenue — last 30 days (UTC dates)
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <SalesOverTimeChart data={salesOverTime} />
          </CardContent>
        </Card>
      </div>

      <div
        className="animate-in fade-in slide-in-from-bottom-4 fill-mode-both duration-500 motion-reduce:animate-none"
        style={{ animationDelay: "140ms" }}
      >
        <Card className="overflow-hidden border-border/50 bg-gradient-to-b from-card to-card/80 shadow-md dark:border-border/40 dark:from-card/90 dark:to-card/60 dark:shadow-lg dark:shadow-black/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Top selling medicines</CardTitle>
            <CardDescription>
              By line revenue (qty × price) on posted invoices
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            {topMedicines.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                No sales data yet. Complete sales from POS to populate this chart.
              </p>
            ) : (
              <TopMedicinesChart data={topMedicines} />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
