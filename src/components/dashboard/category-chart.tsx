"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { CategorySlice } from "@/lib/services/analytics.service";
import { useMemo } from "react";
import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

const COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

const currency = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

const tooltipBox =
  "rounded-xl border border-border/50 bg-popover/95 px-3 py-2.5 text-sm shadow-xl shadow-black/5 backdrop-blur-md dark:shadow-black/40";

export function CategoryPieChart({ data }: { data: CategorySlice[] }) {
  const chartData = useMemo(
    () => data.filter((d) => d.value > 0),
    [data]
  );

  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
          <Pie
            data={chartData}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={56}
            outerRadius={96}
            paddingAngle={2}
            stroke="hsl(var(--background))"
            strokeWidth={2}
          >
            {chartData.map((_, i) => (
              <Cell
                key={i}
                fill={COLORS[i % COLORS.length]}
                className="outline-none"
              />
            ))}
          </Pie>
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const row = payload[0].payload as CategorySlice;
              return (
                <div className={tooltipBox}>
                  <p className="font-medium">{row.name}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {currency(row.value)}
                  </p>
                </div>
              );
            }}
          />
          <Legend
            verticalAlign="bottom"
            height={36}
            formatter={(value) => (
              <span className="text-xs text-muted-foreground">{value}</span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryChartCard({
  title,
  description,
  data,
}: {
  title: string;
  description: string;
  data: CategorySlice[];
}) {
  const hasData = data.some((d) => d.value > 0);

  return (
    <Card className="overflow-hidden border-border/50 bg-gradient-to-b from-card to-card/80 shadow-md dark:border-border/40 dark:from-card/90 dark:to-card/60 dark:shadow-lg dark:shadow-black/20">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        {!hasData ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            No category data for this period (uses product schedule type).
          </p>
        ) : (
          <CategoryPieChart data={data} />
        )}
      </CardContent>
    </Card>
  );
}
