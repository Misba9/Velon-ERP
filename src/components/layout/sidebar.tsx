"use client";

import { useMemo, useState } from "react";
import type { ElementType } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Building2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  LayoutDashboard,
  Package,
  ScanLine,
  Settings,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
  LogOut,
} from "lucide-react";

import { ADMIN_TOKEN_STORAGE_KEY } from "@/lib/admin-auth/storage";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PATHS } from "@/lib/paths";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { ROLE_LABELS, type UserRole } from "@/types/roles";

type SidebarScope = "business" | "sales" | "admin";

type IconComponent = ElementType<{ className?: string }>;

type MenuItem = {
  title: string;
  href: string;
  icon: IconComponent;
};

const BUSINESS_MENU: MenuItem[] = [
  { title: "Dashboard", href: "/business/dashboard", icon: LayoutDashboard },
  { title: "Inventory", href: "/business/inventory", icon: Package },
  { title: "Billing", href: "/business/billing", icon: CreditCard },
  { title: "POS", href: "/business/pos", icon: ScanLine },
  { title: "Customers", href: "/business/customers", icon: Users },
  { title: "Reports", href: "/business/reports", icon: TrendingUp },
  {
    title: "Subscription",
    href: "/business/subscription",
    icon: CreditCard,
  },
  { title: "Settings", href: "/business/settings", icon: Settings },
];

const ADMIN_MENU: MenuItem[] = [
  { title: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { title: "Businesses", href: "/admin/businesses", icon: Building2 },
  {
    title: "Subscriptions",
    href: "/admin/subscriptions",
    icon: CreditCard,
  },
  { title: "Analytics", href: "/admin/analytics", icon: BarChart3 },
  { title: "Settings", href: "/admin/settings", icon: Settings },
];

const SALES_MENU: MenuItem[] = [
  { title: "Dashboard", href: "/sales/dashboard", icon: LayoutDashboard },
  { title: "Leads", href: "/sales/leads", icon: UserPlus },
  { title: "Earnings", href: "/sales/earnings", icon: Wallet },
  { title: "Settings", href: "/sales/settings", icon: Settings },
];

function isActive(href: string, pathname: string) {
  if (!pathname) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Sidebar({
  scope,
  role,
  userEmail,
  className,
  collapsible = true,
  defaultCollapsed = false,
  onNavigate,
}: {
  scope: SidebarScope;
  role?: UserRole;
  userEmail?: string | null;
  className?: string;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname() ?? "";
  const router = useRouter();

  const resolvedRole = role ?? null;
  const loadingRole = false;
  const [collapsed, setCollapsed] = useState<boolean>(defaultCollapsed);

  const effectiveMenu = useMemo(() => {
    if (loadingRole || !resolvedRole) return [] as MenuItem[];

    // "staff" is a business-side role in this app; show the Business menu.
    const normalizedRole =
      resolvedRole === "staff" ? ("business_owner" as const) : resolvedRole;

    if (normalizedRole === "business_owner") return BUSINESS_MENU;
    if (normalizedRole === "sales_partner") return SALES_MENU;
    if (normalizedRole === "admin") return ADMIN_MENU;
    return [] as MenuItem[];
  }, [loadingRole, resolvedRole]);

  const roleLabel =
    resolvedRole && resolvedRole in ROLE_LABELS
      ? ROLE_LABELS[resolvedRole]
      : null;

  async function handleLogout() {
    if (scope === "admin") {
      if (typeof window !== "undefined") {
        localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
      }
      router.replace(PATHS.admin.login);
      return;
    }
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace(scope === "sales" ? PATHS.sales.login : PATHS.business.login);
  }

  return (
    <aside
      className={cn(
        "flex h-screen flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200",
        collapsed ? "w-16" : "w-64",
        className
      )}
      aria-label="Sidebar navigation"
    >
      <div
        className={cn(
          "flex items-center gap-2 border-b border-sidebar-border px-3 py-3",
          collapsed && "justify-center"
        )}
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Activity className="h-5 w-5" />
        </div>
        <div className={cn("min-w-0", collapsed && "hidden")}>
          <p className="truncate text-sm font-semibold leading-tight">
            Medical Smart ERP
          </p>
          <p className="truncate text-xs text-sidebar-foreground/70">
            {roleLabel ?? "—"}
          </p>
        </div>

        {collapsible ? (
          <button
            type="button"
            className={cn(
              "ml-auto inline-flex items-center justify-center rounded-md p-1 text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent/40 hover:text-sidebar-accent-foreground",
              collapsed && "ml-0"
            )}
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        ) : null}
      </div>

      <nav className={cn("flex flex-1 flex-col gap-1 p-2", collapsed && "p-1")}>
        {loadingRole ? (
          <div className={cn("space-y-2 px-2 py-3", collapsed && "px-1")}>
            <Skeleton className="h-9 w-full rounded-lg" />
            <Skeleton className="h-9 w-full rounded-lg" />
            <Skeleton className="h-9 w-full rounded-lg" />
          </div>
        ) : null}

        {effectiveMenu.map((item) => {
          const active = isActive(item.href, pathname);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                collapsed && "gap-0 px-2 justify-center",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent/80 hover:text-sidebar-accent-foreground"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0 opacity-90",
                  collapsed && "opacity-95"
                )}
              />
              <span className={cn("truncate", collapsed && "hidden")}>
                {item.title}
              </span>
            </Link>
          );
        })}
      </nav>

      {userEmail ? (
        <div className={cn("border-t border-sidebar-border p-3", collapsed && "p-2")}>
          <div className={cn("mb-2", collapsed && "hidden")}>
            <p className="truncate text-xs font-medium text-sidebar-foreground">
              Signed in
            </p>
            <p className="truncate text-xs text-sidebar-foreground/70">
              {userEmail}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={cn("w-full justify-start", collapsed && "justify-center px-0")}
            onClick={() => {
              void handleLogout();
            }}
          >
            <LogOut className="h-4 w-4" />
            <span className={cn("ml-2", collapsed && "hidden")}>Log out</span>
          </Button>
          <p
            className={cn(
              "mt-2 truncate text-[11px] text-sidebar-foreground/60",
              collapsed && "hidden"
            )}
          >
            {roleLabel ?? "Account"}
          </p>
        </div>
      ) : null}
    </aside>
  );
}

