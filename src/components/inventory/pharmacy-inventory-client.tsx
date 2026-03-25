"use client";

import { InventoryAlertsBanner } from "@/components/inventory/inventory-alerts-banner";
import { InventoryFilters } from "@/components/inventory/inventory-filters";
import {
  BatchAddModal,
  BatchEditModal,
  StockPurchaseModal,
} from "@/components/inventory/inventory-modals";
import { ReorderSuggestionsCard } from "@/components/inventory/reorder-suggestions";
import { InventoryTable } from "@/components/inventory/inventory-table";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { usePharmacyInventory } from "@/hooks/use-pharmacy-inventory";
import type { ExpiryFilter, InventoryBatchRow, StockFilter } from "@/types/inventory";
import { Plus, Radio } from "lucide-react";
import { useCallback, useState } from "react";

export function PharmacyInventoryClient() {
  const {
    businessId,
    businessLoading,
    rows,
    products,
    suppliers,
    loading,
    error,
    refresh,
    supabase,
  } = usePharmacyInventory();

  const [expiryFilter, setExpiryFilter] = useState<ExpiryFilter>("all");
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");
  const [addOpen, setAddOpen] = useState(false);
  const [editRow, setEditRow] = useState<InventoryBatchRow | null>(null);
  const [purchaseRow, setPurchaseRow] = useState<InventoryBatchRow | null>(null);
  const [suggestKey, setSuggestKey] = useState(0);

  const refreshAll = useCallback(async () => {
    await refresh();
    setSuggestKey((k) => k + 1);
  }, [refresh]);

  if (businessLoading) {
    return (
      <p className="text-sm text-muted-foreground">Loading workspace…</p>
    );
  }

  if (!businessId) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Pharmacy inventory</CardTitle>
          <CardDescription>
            Your account is not linked to a business yet. Ask a super admin to
            set <code className="rounded bg-muted px-1">business_id</code> on
            your user in the <code className="rounded bg-muted px-1">users</code>{" "}
            table, and create a row in <code className="rounded bg-muted px-1">businesses</code>.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Pharmacy inventory
          </h1>
          <p className="text-muted-foreground">
            Batches, expiry, stock levels, and suppliers. Purchases update stock
            automatically; this page listens in realtime when replication is
            enabled in Supabase.
          </p>
          <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
            <Radio className="h-3.5 w-3.5 text-primary" />
            Realtime channel active for inventory tables
          </p>
        </div>
        <Button type="button" onClick={() => setAddOpen(true)} className="shrink-0">
          <Plus className="mr-2 h-4 w-4" />
          Add medicine / batch
        </Button>
      </div>

      {error ? (
        <p className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <InventoryAlertsBanner rows={rows} />

      <ReorderSuggestionsCard businessId={businessId} refreshKey={suggestKey} />

      <Card>
        <CardHeader className="space-y-4 pb-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-lg">Stock by batch</CardTitle>
              <CardDescription>
                Filter by expiry window and stock level. Low stock uses each
                batch&apos;s reorder point.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refreshAll()}
              disabled={loading}
            >
              Refresh
            </Button>
          </div>
          <InventoryFilters
            expiryFilter={expiryFilter}
            stockFilter={stockFilter}
            onExpiryChange={setExpiryFilter}
            onStockChange={setStockFilter}
          />
        </CardHeader>
        <CardContent>
          {loading && rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">Loading batches…</p>
          ) : (
            <InventoryTable
              rows={rows}
              expiryFilter={expiryFilter}
              stockFilter={stockFilter}
              onEdit={(r) => setEditRow(r)}
              onPurchase={(r) => setPurchaseRow(r)}
            />
          )}
        </CardContent>
      </Card>

      <BatchAddModal
        open={addOpen}
        onOpenChange={setAddOpen}
        businessId={businessId}
        supabase={supabase}
        products={products}
        suppliers={suppliers}
        onSuccess={() => void refreshAll()}
      />

      <StockPurchaseModal
        open={purchaseRow !== null}
        onOpenChange={(o) => !o && setPurchaseRow(null)}
        businessId={businessId}
        supabase={supabase}
        products={products}
        suppliers={suppliers}
        onSuccess={() => void refreshAll()}
        initial={purchaseRow}
      />

      <BatchEditModal
        open={editRow !== null}
        onOpenChange={(o) => !o && setEditRow(null)}
        supabase={supabase}
        suppliers={suppliers}
        onSuccess={() => void refreshAll()}
        initial={editRow}
      />
    </div>
  );
}
