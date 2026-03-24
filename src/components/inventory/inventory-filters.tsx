"use client";

import { Label } from "@/components/ui/label";
import type { ExpiryFilter, StockFilter } from "@/types/inventory";

const expiryOptions: { value: ExpiryFilter; label: string }[] = [
  { value: "all", label: "All expiry" },
  { value: "expired", label: "Expired" },
  { value: "d30", label: "Expires ≤ 30 days" },
  { value: "d60", label: "Expires ≤ 60 days" },
  { value: "d90", label: "Expires ≤ 90 days" },
];

const stockOptions: { value: StockFilter; label: string }[] = [
  { value: "all", label: "All stock" },
  { value: "out", label: "Out of stock" },
  { value: "low", label: "Low stock" },
  { value: "ok", label: "Above reorder" },
];

export function InventoryFilters({
  expiryFilter,
  stockFilter,
  onExpiryChange,
  onStockChange,
}: {
  expiryFilter: ExpiryFilter;
  stockFilter: StockFilter;
  onExpiryChange: (v: ExpiryFilter) => void;
  onStockChange: (v: StockFilter) => void;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
      <div className="grid gap-2">
        <Label htmlFor="expiry-filter">Expiry</Label>
        <select
          id="expiry-filter"
          value={expiryFilter}
          onChange={(e) => onExpiryChange(e.target.value as ExpiryFilter)}
          className="flex h-9 w-full min-w-[200px] rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-auto"
        >
          {expiryOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="stock-filter">Stock</Label>
        <select
          id="stock-filter"
          value={stockFilter}
          onChange={(e) => onStockChange(e.target.value as StockFilter)}
          className="flex h-9 w-full min-w-[180px] rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-auto"
        >
          {stockOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
