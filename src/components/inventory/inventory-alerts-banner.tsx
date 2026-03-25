"use client";

import { Badge } from "@/components/ui/badge";
import { inventoryAlertStats } from "@/lib/inventory-utils";
import type { InventoryBatchRow } from "@/types/inventory";
import { AlertTriangle, CalendarClock, Package } from "lucide-react";

export function InventoryAlertsBanner({ rows }: { rows: InventoryBatchRow[] }) {
  const s = inventoryAlertStats(rows);
  if (
    s.expired === 0 &&
    s.d30 === 0 &&
    s.d60 === 0 &&
    s.d90 === 0 &&
    s.expiryCritical === 0 &&
    s.expiryWarning === 0 &&
    s.low === 0 &&
    s.out === 0
  ) {
    return null;
  }

  return (
    <div className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-4">
      <div className="mb-2 flex items-center gap-2 text-sm font-medium text-amber-900 dark:text-amber-100">
        <AlertTriangle className="h-4 w-4 shrink-0" />
        Alerts
      </div>
      <div className="flex flex-wrap gap-2">
        {s.expired > 0 ? (
          <Badge variant="destructive" className="gap-1">
            <CalendarClock className="h-3 w-3" />
            {s.expired} expired batch{s.expired === 1 ? "" : "es"}
          </Badge>
        ) : null}
        {s.expiryCritical > 0 ? (
          <Badge variant="destructive" className="gap-1">
            <CalendarClock className="h-3 w-3" />
            Expiry under 7d: {s.expiryCritical}
          </Badge>
        ) : null}
        {s.expiryWarning > 0 ? (
          <Badge variant="warning" className="gap-1">
            Expiry 7–29d: {s.expiryWarning}
          </Badge>
        ) : null}
        {s.d30 > 0 ? (
          <Badge variant="secondary" className="gap-1">
            ≤30d: {s.d30}
          </Badge>
        ) : null}
        {s.d60 > 0 ? (
          <Badge variant="secondary" className="gap-1">
            ≤60d: {s.d60}
          </Badge>
        ) : null}
        {s.d90 > 0 ? (
          <Badge variant="outline" className="gap-1">
            ≤90d: {s.d90}
          </Badge>
        ) : null}
        {s.low > 0 ? (
          <Badge variant="warning" className="gap-1">
            <Package className="h-3 w-3" />
            {s.low} low stock
          </Badge>
        ) : null}
        {s.out > 0 ? (
          <Badge variant="destructive" className="gap-1">
            {s.out} out of stock
          </Badge>
        ) : null}
      </div>
    </div>
  );
}
