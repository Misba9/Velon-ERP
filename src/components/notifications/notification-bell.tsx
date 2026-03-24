"use client";

import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { User } from "@supabase/supabase-js";
import {
  Bell,
  CalendarClock,
  CreditCard,
  Package,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

type NotifRow = {
  id: string;
  type: string;
  title: string;
  body: string;
  action_href: string | null;
  read_at: string | null;
  created_at: string;
};

function iconFor(type: string) {
  switch (type) {
    case "low_stock":
      return Package;
    case "expiry_alert":
      return CalendarClock;
    case "subscription_expiry":
      return CreditCard;
    default:
      return Sparkles;
  }
}

export function NotificationBell({
  user,
  inventoryHref = "/inventory",
}: {
  user: User;
  /** Omit or null to hide the inventory shortcut (e.g. sales partners). */
  inventoryHref?: string | null;
}) {
  const router = useRouter();
  const [items, setItems] = useState<NotifRow[]>([]);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadList = useCallback(async () => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("user_notifications")
      .select(
        "id, type, title, body, action_href, read_at, created_at"
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(40);
    if (error) {
      if (error.code !== "42P01") {
        console.warn("Notifications load:", error.message);
      }
      setItems([]);
      return;
    }
    setItems((data ?? []) as NotifRow[]);
  }, [user.id]);

  const runSync = useCallback(async () => {
    setLoading(true);
    try {
      await fetch("/api/notifications/sync", { method: "POST" });
      await loadList();
    } finally {
      setLoading(false);
    }
  }, [loadList]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from("users")
        .select("business_id")
        .eq("id", user.id)
        .maybeSingle();
      if (!cancelled) {
        setBusinessId((data?.business_id as string | null) ?? null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user.id]);

  useEffect(() => {
    void runSync();
  }, [runSync]);

  useEffect(() => {
    const supabase = createClient();

    function debouncedSync() {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        debounceRef.current = null;
        void runSync();
      }, 700);
    }

    const main = supabase
      .channel(`user-notifications:${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "user_notifications",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          void loadList();
        }
      )
      .subscribe();

    const stock = supabase
      .channel(`stock-signals:${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "inventory_batches",
        },
        debouncedSync
      );

    if (businessId) {
      stock.on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "subscriptions",
          filter: `business_id=eq.${businessId}`,
        },
        debouncedSync
      );
    }

    stock.subscribe();

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      void supabase.removeChannel(main);
      void supabase.removeChannel(stock);
    };
  }, [user.id, businessId, loadList, runSync]);

  const unread = items.filter((n) => !n.read_at).length;

  async function markRead(id: string) {
    await fetch("/api/notifications/mark-read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    await loadList();
  }

  async function markAllRead() {
    await fetch("/api/notifications/mark-read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    await loadList();
  }

  async function onItemActivate(n: NotifRow) {
    if (!n.read_at) await markRead(n.id);
    if (n.action_href) {
      router.push(n.action_href);
    }
  }

  return (
    <DropdownMenu
      onOpenChange={(open) => {
        if (open) void runSync();
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          type="button"
          aria-label={`Notifications${unread > 0 ? `, ${unread} unread` : ""}`}
        >
          <Bell className="h-4 w-4" />
          {unread > 0 ? (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground">
              {unread > 9 ? "9+" : unread}
            </span>
          ) : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className="w-80 max-w-[calc(100vw-2rem)] p-0 sm:w-96"
        align="end"
      >
        <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
          <DropdownMenuLabel className="p-0 text-sm font-semibold">
            Notifications
          </DropdownMenuLabel>
          <div className="flex items-center gap-1">
            {loading ? (
              <span className="text-xs text-muted-foreground">Updating…</span>
            ) : null}
            {unread > 0 ? (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs"
                type="button"
                onClick={() => void markAllRead()}
              >
                Mark all read
              </Button>
            ) : null}
          </div>
        </div>
        <div className="max-h-80 overflow-y-auto">
          {items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">
              You&apos;re all caught up. Alerts appear for low stock, nearing
              expiry, and subscription dates.
            </p>
          ) : (
            <ul className="divide-y">
              {items.map((n) => {
                const Icon = iconFor(n.type);
                const unreadRow = !n.read_at;
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      className={cn(
                        "flex w-full gap-3 px-3 py-3 text-left text-sm transition-colors hover:bg-muted/80",
                        unreadRow && "bg-primary/5"
                      )}
                      onClick={() => void onItemActivate(n)}
                    >
                      <div
                        className={cn(
                          "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border",
                          n.type === "low_stock" &&
                            "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200",
                          n.type === "expiry_alert" &&
                            "border-orange-500/30 bg-orange-500/10 text-orange-900 dark:text-orange-100",
                          n.type === "subscription_expiry" &&
                            "border-primary/30 bg-primary/10 text-primary"
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={cn(
                              "font-medium leading-tight",
                              unreadRow && "text-foreground"
                            )}
                          >
                            {n.title}
                          </span>
                          {unreadRow ? (
                            <Badge variant="default" className="h-5 shrink-0 text-[10px]">
                              New
                            </Badge>
                          ) : null}
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground leading-snug">
                          {n.body}
                        </p>
                        <p className="mt-1 text-[10px] text-muted-foreground">
                          {new Date(n.created_at).toLocaleString(undefined, {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </p>
                        {n.action_href ? (
                          <span className="mt-1 inline-block text-xs font-medium text-primary">
                            Open →
                          </span>
                        ) : null}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        {inventoryHref ? (
          <>
            <DropdownMenuSeparator className="m-0" />
            <div className="px-3 py-2">
              <Button variant="outline" size="sm" className="w-full" asChild>
                <Link href={inventoryHref}>Inventory</Link>
              </Button>
            </div>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
