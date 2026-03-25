"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { DashboardStats } from "@/lib/services/analytics.service";
import { cn } from "@/lib/utils";
import {
  CalendarClock,
  IndianRupee,
  Package,
  ShoppingCart,
  TrendingUp,
} from "lucide-react";

const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

export function StatsCards({
  stats,
  hasBusiness,
  loading,
}: {
  stats: DashboardStats | null;
  hasBusiness: boolean;
  loading?: boolean;
}) {
  const na = !hasBusiness || !stats;
  const s = stats;

  const cards = [
    {
      key: "sales",
      title: "Total sales",
      icon: TrendingUp,
      iconClass: "text-primary",
      value: na ? "—" : inr(s!.totalSales),
      desc: "Posted invoices in selected period",
      gradient:
        "from-card via-card to-primary/[0.07] dark:via-card/90 dark:to-primary/[0.12]",
      blob: "bg-primary/15 dark:bg-primary/25",
    },
    {
      key: "today",
      title: "Today's revenue",
      icon: IndianRupee,
      iconClass: "text-emerald-600 dark:text-emerald-400",
      value: na ? "—" : inr(s!.todayRevenue),
      desc: "Posted today (UTC)",
      gradient:
        "from-card via-card to-emerald-500/[0.08] dark:via-card/90 dark:to-emerald-500/[0.14]",
      blob: "bg-emerald-500/20 dark:bg-emerald-400/20",
    },
    {
      key: "orders",
      title: "Total orders",
      icon: ShoppingCart,
      iconClass: "text-sky-600 dark:text-sky-400",
      value: na ? "—" : String(s!.totalOrders),
      desc: "Posted invoices in selected period",
      gradient:
        "from-card via-card to-sky-500/[0.08] dark:via-card/90 dark:to-sky-500/[0.12]",
      blob: "bg-sky-500/20 dark:bg-sky-400/15",
    },
    {
      key: "low",
      title: "Low stock items",
      icon: Package,
      iconClass: "text-amber-600 dark:text-amber-400",
      value: na ? "—" : String(s!.lowStockCount),
      desc: "Batches with qty > 0 and ≤ reorder point",
      gradient:
        "from-card via-card to-amber-500/[0.09] dark:via-card/90 dark:to-amber-500/[0.12]",
      blob: "bg-amber-500/25 dark:bg-amber-400/20",
    },
    {
      key: "expiry",
      title: "Expiring soon",
      icon: CalendarClock,
      iconClass: "text-rose-600 dark:text-rose-400",
      value: na ? "—" : String(s!.expiringSoonCount),
      desc: "Batches expiring within 90 days",
      gradient:
        "from-card via-card to-rose-500/[0.08] dark:via-card/90 dark:to-rose-500/[0.12]",
      blob: "bg-rose-500/20 dark:bg-rose-400/15",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {cards.map((c, i) => (
        <div
          key={c.key}
          className="animate-in fade-in slide-in-from-bottom-4 fill-mode-both duration-500 motion-reduce:animate-none"
          style={{ animationDelay: `${i * 50}ms` }}
        >
          <Card
            className={cn(
              "relative overflow-hidden border-border/50 bg-gradient-to-br shadow-md transition-shadow duration-300 hover:shadow-lg hover:shadow-primary/[0.06] dark:border-border/40 dark:shadow-none dark:hover:shadow-lg dark:hover:shadow-primary/10",
              c.gradient,
              loading && "opacity-70"
            )}
          >
            <div
              className={cn(
                "pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full blur-2xl",
                c.blob
              )}
            />
            <CardHeader className="relative flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {c.title}
              </CardTitle>
              <c.icon className={cn("relative z-10 h-4 w-4", c.iconClass)} />
            </CardHeader>
            <CardContent className="relative">
              <p className="text-2xl font-bold tracking-tight">{c.value}</p>
              <CardDescription className="mt-1">{c.desc}</CardDescription>
            </CardContent>
          </Card>
        </div>
      ))}
    </div>
  );
}
