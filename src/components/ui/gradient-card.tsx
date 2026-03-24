"use client";

import { cn } from "@/lib/utils";
import type { HTMLAttributes } from "react";

type GradientCardProps = HTMLAttributes<HTMLDivElement> & {
  children: React.ReactNode;
  /** Accent tint: primary | violet | emerald | amber | rose */
  accent?: "primary" | "violet" | "emerald" | "amber" | "rose";
  /** Softer border glow */
  glow?: boolean;
  /** Stagger delay (seconds) for entrance animation */
  delay?: number;
};

const accentRing: Record<NonNullable<GradientCardProps["accent"]>, string> = {
  primary:
    "from-primary/20 via-primary/[0.07] to-transparent dark:from-primary/25 dark:via-primary/10",
  violet:
    "from-violet-500/20 via-violet-500/[0.08] to-transparent dark:from-violet-400/20 dark:via-violet-500/10",
  emerald:
    "from-emerald-500/18 via-emerald-500/[0.06] to-transparent dark:from-emerald-400/18 dark:via-emerald-500/10",
  amber:
    "from-amber-500/20 via-amber-500/[0.07] to-transparent dark:from-amber-400/18 dark:via-amber-500/10",
  rose: "from-rose-500/18 via-rose-500/[0.06] to-transparent dark:from-rose-400/18 dark:via-rose-500/10",
};

export function GradientCard({
  children,
  accent = "primary",
  className,
  glow = true,
  delay = 0,
  style,
  ...props
}: GradientCardProps) {
  return (
    <div
      {...props}
      style={{
        ...style,
        animationDelay: `${delay}s`,
      }}
      className={cn(
        "group relative overflow-hidden rounded-xl border border-border/60 bg-card/80 shadow-sm backdrop-blur-sm transition-shadow duration-300 animate-in fade-in zoom-in-95 fill-mode-both duration-500 motion-reduce:animate-none motion-reduce:opacity-100 motion-reduce:transform-none hover:shadow-md hover:shadow-primary/5 dark:border-border/50 dark:bg-card/60",
        className
      )}
    >
      <div
        className={cn(
          "pointer-events-none absolute inset-0 bg-gradient-to-br opacity-90",
          accentRing[accent]
        )}
        aria-hidden
      />
      {glow ? (
        <div
          className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-gradient-to-br from-primary/15 to-transparent blur-2xl transition-opacity duration-500 group-hover:opacity-100 dark:from-primary/25"
          aria-hidden
        />
      ) : null}
      <div className="relative">{children}</div>
    </div>
  );
}
