"use client";

import { createClient } from "@/lib/supabase/client";
import type { SessionKind } from "@/components/layout/dashboard-shell";
import { ROLE_LABELS, type UserRole } from "@/types/roles";
import type { User } from "@supabase/supabase-js";
import { LogOut, Menu, Settings } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { BillingPlan } from "@/lib/billing/plans";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Sidebar } from "./sidebar";
import { ADMIN_TOKEN_STORAGE_KEY } from "@/lib/admin-auth/storage";
import { PATHS } from "@/lib/paths";
import { cn } from "@/lib/utils";
import { useRef, useState } from "react";

type TopbarProps = {
  user: User;
  role: UserRole;
  billingPlan?: BillingPlan;
  sessionKind?: SessionKind;
  layoutVariant?: "default" | "partner";
  settingsHref?: string;
};

function initialsFromEmail(email: string | undefined) {
  if (!email) return "U";
  const part = email.split("@")[0] ?? "U";
  return part.slice(0, 2).toUpperCase();
}

export function Topbar({
  user,
  role,
  sessionKind = "supabase",
  layoutVariant = "default",
  settingsHref = PATHS.business.settings,
}: TopbarProps) {
  const router = useRouter();
  const supabase = useRef(createClient()).current;
  const [open, setOpen] = useState(false);

  async function handleSignOut() {
    if (sessionKind === "admin") {
      if (typeof window !== "undefined") {
        localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
      }
      router.replace(PATHS.admin.login);
      router.refresh();
      return;
    }

    await fetch("/api/auth/clear-extra-sessions", { method: "POST" });
    if (sessionKind === "dev") {
      await fetch("/api/auth/dev/logout", { method: "POST" });
    }
    await supabase.auth.signOut();
    const dest =
      role === "sales_partner" ? PATHS.sales.login : PATHS.business.login;
    router.replace(dest);
    router.refresh();
  }

  const showNotifications =
    sessionKind === "supabase" &&
    (role === "business_owner" || role === "staff" || role === "sales_partner");

  return (
    <header
      className={cn(
        "sticky top-0 z-40 flex h-14 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:px-6",
        layoutVariant === "partner" && "h-12 border-border/60"
      )}
    >
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="outline" size="icon" className="md:hidden">
            <Menu className="h-4 w-4" />
            <span className="sr-only">Open menu</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-72 p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Navigation</SheetTitle>
          </SheetHeader>
          <Sidebar
            scope={role === "sales_partner" ? "sales" : "business"}
            role={role}
            userEmail={user.email}
            className="w-full border-0"
            collapsible={false}
            onNavigate={() => setOpen(false)}
          />
        </SheetContent>
      </Sheet>

      <div className="flex flex-1 items-center justify-between gap-4">
        <div className="hidden md:block">
          <p
            className={cn(
              "text-muted-foreground",
              layoutVariant === "partner" ? "text-xs" : "text-sm"
            )}
          >
            Welcome back — {ROLE_LABELS[role]}
          </p>
        </div>
        <div className="flex flex-1 items-center md:justify-end md:flex-initial gap-2">
          <ThemeToggle />
          {showNotifications ? (
            <NotificationBell
              user={user}
              inventoryHref={
                role === "business_owner" || role === "staff"
                  ? PATHS.business.inventory
                  : null
              }
            />
          ) : null}
          <Button variant="ghost" size="icon" asChild>
            <Link href={settingsHref} aria-label="Settings">
              <Settings className="h-4 w-4" />
            </Link>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="relative h-9 w-9 rounded-full"
              >
                <Avatar className="h-9 w-9">
                  <AvatarFallback>
                    {initialsFromEmail(user.email)}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">Account</p>
                  <p className="text-xs leading-none text-muted-foreground truncate">
                    {user.email}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href={settingsHref}>Settings</Link>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleSignOut}>
                <LogOut className="mr-2 h-4 w-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
