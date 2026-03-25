"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { TopProduct } from "@/lib/services/analytics.service";
import {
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

export function TopProductsChart({ data }: { data: TopProduct[] }) {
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
            <linearGradient id="topProductsBarGrad" x1="0" y1="0" x2="1" y2="0">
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
              const row = payload[0].payload as TopProduct & {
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
            fill="url(#topProductsBarGrad)"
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

export function TopProductsCard({
  title,
  description,
  data,
}: {
  title: string;
  description: string;
  data: TopProduct[];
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
            No product sales in this period.
          </p>
        ) : (
          <TopProductsChart data={data} />
        )}
      </CardContent>
    </Card>
  );
}
