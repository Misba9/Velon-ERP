"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  daysUntilExpiry,
  expiryAlertLevel,
  expiryBucket,
  matchesExpiryFilter,
  matchesStockFilter,
} from "@/lib/inventory-utils";
import { cn } from "@/lib/utils";
import type {
  ExpiryFilter,
  InventoryBatchRow,
  StockFilter,
} from "@/types/inventory";
import { Pencil, ShoppingCart } from "lucide-react";

function formatQty(n: number) {
  const v = Number(n);
  if (Number.isInteger(v)) return String(v);
  return v.toFixed(2).replace(/\.?0+$/, "");
}

function expiryBadge(row: InventoryBatchRow) {
  const d = daysUntilExpiry(row.expiry_date);
  const b = expiryBucket(d);
  if (b === "none")
    return (
      <Badge variant="outline" className="font-normal">
        No date
      </Badge>
    );
  if (b === "expired")
    return (
      <Badge variant="destructive" className="font-normal">
        Expired
      </Badge>
    );
  if (b === "d30")
    return (
      <Badge variant="warning" className="font-normal">
        {d}d left
      </Badge>
    );
  if (b === "d60" || b === "d90")
    return (
      <Badge variant="secondary" className="font-normal">
        {d}d left
      </Badge>
    );
  return (
    <Badge variant="success" className="font-normal">
      {d}d left
    </Badge>
  );
}

export function InventoryTable({
  rows,
  expiryFilter,
  stockFilter,
  onEdit,
  onPurchase,
}: {
  rows: InventoryBatchRow[];
  expiryFilter: ExpiryFilter;
  stockFilter: StockFilter;
  onEdit: (row: InventoryBatchRow) => void;
  onPurchase: (row: InventoryBatchRow) => void;
}) {
  const filtered = rows.filter(
    (r) =>
      matchesExpiryFilter(r, expiryFilter) &&
      matchesStockFilter(r, stockFilter)
  );

  if (filtered.length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
        No batches match the current filters.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full min-w-[920px] text-left text-sm">
        <thead className="border-b bg-muted/50 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          <tr>
            <th className="px-3 py-3">Medicine</th>
            <th className="px-3 py-3">Batch</th>
            <th className="px-3 py-3">Expiry</th>
            <th className="px-3 py-3 text-right">Qty</th>
            <th className="px-3 py-3 text-right">Reorder</th>
            <th className="px-3 py-3">Supplier</th>
            <th className="px-3 py-3 text-right">Buy / Sell</th>
            <th className="px-3 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {filtered.map((row) => {
            const q = Number(row.quantity);
            const low = q > 0 && q <= Number(row.reorder_point);
            const out = q <= 0;
            const d = daysUntilExpiry(row.expiry_date);
            const expLevel = expiryAlertLevel(d);
            return (
              <tr
                key={row.id}
                className={cn(
                  "bg-card hover:bg-muted/30",
                  expLevel === "critical" &&
                    "border-l-4 border-l-destructive bg-destructive/[0.04]",
                  expLevel === "warning" &&
                    "border-l-4 border-l-amber-500 bg-amber-500/[0.04]",
                  low && expLevel === "ok" && "bg-amber-500/[0.06]"
                )}
              >
                <td className="px-3 py-3">
                  <div className="font-medium">{row.product_name}</div>
                  {row.composition ? (
                    <div className="text-xs text-muted-foreground line-clamp-2">
                      {row.composition}
                    </div>
                  ) : null}
                  {row.schedule_type ? (
                    <Badge variant="outline" className="mt-1 text-[10px]">
                      {row.schedule_type}
                    </Badge>
                  ) : null}
                </td>
                <td className="px-3 py-3 font-mono text-xs">{row.batch_no}</td>
                <td className="px-3 py-3">
                  <div className="flex flex-col gap-1">
                    {expiryBadge(row)}
                    {row.expiry_date ? (
                      <span className="text-xs text-muted-foreground">
                        {row.expiry_date}
                      </span>
                    ) : null}
                  </div>
                </td>
                <td className="px-3 py-3 text-right">
                  <span
                    className={
                      out
                        ? "font-semibold text-destructive"
                        : low
                          ? "font-semibold text-amber-700 dark:text-amber-300"
                          : "font-medium"
                    }
                  >
                    {formatQty(row.quantity)}
                  </span>
                </td>
                <td className="px-3 py-3 text-right text-muted-foreground">
                  {formatQty(row.reorder_point)}
                </td>
                <td className="px-3 py-3">
                  <div>{row.supplier_name ?? "—"}</div>
                  {row.supplier_phone ? (
                    <div className="text-xs text-muted-foreground">
                      {row.supplier_phone}
                    </div>
                  ) : null}
                </td>
                <td className="px-3 py-3 text-right text-xs text-muted-foreground">
                  {formatQty(row.purchase_price)} / {formatQty(row.selling_price)}
                </td>
                <td className="px-3 py-3 text-right">
                  <div className="flex justify-end gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      title="Record purchase"
                      onClick={() => onPurchase(row)}
                    >
                      <ShoppingCart className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      title="Edit batch"
                      onClick={() => onEdit(row)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
