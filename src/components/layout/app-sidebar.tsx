"use client";

import { planHasFeature, type BillingPlan } from "@/lib/billing/plans";
import { PATHS } from "@/lib/paths";
import { navItemsForRole, type NavItem } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import { ROLE_LABELS, type UserRole } from "@/types/roles";
import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity } from "lucide-react";
import { NAV_ICONS } from "./nav-icons";

type AppSidebarProps = {
  user: User;
  role: UserRole;
  billingPlan?: BillingPlan;
  className?: string;
  onNavigate?: () => void;
  layoutVariant?: "default" | "partner";
};

function NavLink({
  item,
  active,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  onNavigate?: () => void;
}) {
  const Icon = NAV_ICONS[item.icon] ?? Activity;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
        active
          ? "bg-sidebar-accent text-sidebar-accent-foreground"
          : "text-sidebar-foreground/80 hover:bg-sidebar-accent/80 hover:text-sidebar-accent-foreground"
      )}
    >
      <Icon className="h-4 w-4 shrink-0 opacity-90" />
      {item.title}
    </Link>
  );
}

export function AppSidebar({
  user,
  role,
  billingPlan = "starter",
  className,
  onNavigate,
  layoutVariant = "default",
}: AppSidebarProps) {
  const pathname = usePathname();
  const path = pathname ?? "";
  const items = navItemsForRole(role).filter((item) => {
    if (item.href === PATHS.business.partners) {
      return planHasFeature(billingPlan, "partnerModules");
    }
    return true;
  });

  return (
    <aside
      className={cn(
        "flex w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground",
        className
      )}
    >
      <div
        className={cn(
          "flex items-center gap-2 border-b border-sidebar-border px-4",
          layoutVariant === "partner" ? "h-12 py-2" : "h-14"
        )}
      >
        <div
          className={cn(
            "flex items-center justify-center rounded-lg bg-primary text-primary-foreground",
            layoutVariant === "partner" ? "h-8 w-8" : "h-9 w-9"
          )}
        >
          <Activity
            className={layoutVariant === "partner" ? "h-4 w-4" : "h-5 w-5"}
          />
        </div>
        <div className="min-w-0">
          <p
            className={cn(
              "truncate font-semibold leading-tight",
              layoutVariant === "partner"
                ? "text-xs"
                : "text-sm"
            )}
          >
            {layoutVariant === "partner" ? "Partner" : "Medical Smart ERP"}
          </p>
          <p className="truncate text-xs text-sidebar-foreground/70">
            {ROLE_LABELS[role]}
          </p>
        </div>
      </div>
      <nav
        className={cn(
          "flex flex-1 flex-col gap-1",
          layoutVariant === "partner" ? "p-2" : "p-3"
        )}
      >
        {items.map((item) => (
          <NavLink
            key={item.href}
            item={item}
            active={
              item.exact ? path === item.href : path.startsWith(item.href)
            }
            onNavigate={onNavigate}
          />
        ))}
      </nav>
      <div className="border-t border-sidebar-border p-3">
        <p className="truncate px-3 text-xs text-sidebar-foreground/70">
          {user.email}
        </p>
      </div>
    </aside>
  );
}
