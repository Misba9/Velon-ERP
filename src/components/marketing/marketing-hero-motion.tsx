"use client";

import { cn } from "@/lib/utils";

export function MarketingHeroMotion({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "animate-in fade-in slide-in-from-bottom-5 duration-700 motion-reduce:animate-none motion-reduce:opacity-100"
      )}
    >
      {children}
    </div>
  );
}

export function MarketingFadeStagger({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={className}>{children}</div>;
}

export function MarketingFadeItem({
  children,
  className,
  delayMs = 0,
}: {
  children: React.ReactNode;
  className?: string;
  /** Stagger delay in ms */
  delayMs?: number;
}) {
  return (
    <div
      className={cn(
        "animate-in fade-in slide-in-from-bottom-3 fill-mode-both duration-500 motion-reduce:animate-none motion-reduce:opacity-100",
        className
      )}
      style={{ animationDelay: `${delayMs}ms` }}
    >
      {children}
    </div>
  );
}
