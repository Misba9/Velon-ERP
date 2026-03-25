"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { SalesPoint } from "@/lib/services/analytics.service";
import {
  CartesianGrid,
  Line,
  LineChart,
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

export function SalesChart({ data }: { data: SalesPoint[] }) {
  const hasData = data.some((d) => d.revenue > 0);

  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 12, right: 12, left: -8, bottom: 0 }}
        >
          <defs>
            <linearGradient id="salesLineGrad" x1="0" y1="0" x2="1" y2="0">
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
          <Line
            type="monotone"
            dataKey="revenue"
            stroke="url(#salesLineGrad)"
            strokeWidth={2.5}
            dot={{ r: 3, fill: "hsl(var(--chart-1))", strokeWidth: 0 }}
            activeDot={{ r: 5 }}
            connectNulls
            isAnimationActive={hasData}
            animationDuration={900}
            animationEasing="ease-out"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SalesChartCard({
  title,
  description,
  data,
}: {
  title: string;
  description: string;
  data: SalesPoint[];
}) {
  return (
    <Card className="overflow-hidden border-border/50 bg-gradient-to-b from-card to-card/80 shadow-md dark:border-border/40 dark:from-card/90 dark:to-card/60 dark:shadow-lg dark:shadow-black/20">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        {data.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            No sales in this period.
          </p>
        ) : (
          <SalesChart data={data} />
        )}
      </CardContent>
    </Card>
  );
}
