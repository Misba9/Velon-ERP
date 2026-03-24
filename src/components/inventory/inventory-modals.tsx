"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import type {
  InventoryBatchRow,
  ProductRow,
  SupplierRow,
} from "@/types/inventory";

type ModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  businessId: string;
  supabase: SupabaseClient;
  products: ProductRow[];
  suppliers: SupplierRow[];
  onSuccess: () => void;
};

export function BatchAddModal({
  open,
  onOpenChange,
  businessId,
  supabase,
  products,
  suppliers,
  onSuccess,
}: ModalProps) {
  const [newProduct, setNewProduct] = useState(false);
  const [productName, setProductName] = useState("");
  const [composition, setComposition] = useState("");
  const [scheduleType, setScheduleType] = useState("");
  const [productId, setProductId] = useState("");
  const [batchNo, setBatchNo] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [purchasePrice, setPurchasePrice] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [newSupplierName, setNewSupplierName] = useState("");
  const [newSupplierPhone, setNewSupplierPhone] = useState("");
  const [referenceNo, setReferenceNo] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setNewProduct(false);
    setProductName("");
    setComposition("");
    setScheduleType("");
    setProductId(products[0]?.id ?? "");
    setBatchNo("");
    setQuantity("1");
    setPurchasePrice("");
    setSellingPrice("");
    setExpiryDate("");
    setSupplierId(suppliers[0]?.id ?? "");
    setNewSupplierName("");
    setNewSupplierPhone("");
    setReferenceNo("");
  }, [open, products, suppliers]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!batchNo.trim()) {
      setFormError("Batch number is required.");
      return;
    }
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      setFormError("Quantity must be a positive number.");
      return;
    }
    setSubmitting(true);
    try {
      let pid = productId;
      if (newProduct) {
        if (!productName.trim()) {
          setFormError("Medicine name is required.");
          setSubmitting(false);
          return;
        }
        const { data: np, error: pe } = await supabase
          .from("products")
          .insert({
            business_id: businessId,
            name: productName.trim(),
            composition: composition.trim() || null,
            schedule_type: scheduleType.trim() || null,
          })
          .select("id")
          .single();
        if (pe) throw pe;
        pid = np.id as string;
      } else if (!pid) {
        setFormError("Select a medicine or create a new one.");
        setSubmitting(false);
        return;
      }

      let sid: string | null = supplierId || null;
      if (newSupplierName.trim()) {
        const { data: ns, error: se } = await supabase
          .from("suppliers")
          .insert({
            business_id: businessId,
            name: newSupplierName.trim(),
            phone: newSupplierPhone.trim() || null,
          })
          .select("id")
          .single();
        if (se) throw se;
        sid = ns.id as string;
      }

      const { error: ie } = await supabase.from("inventory_purchases").insert({
        business_id: businessId,
        product_id: pid,
        batch_no: batchNo.trim(),
        quantity: qty,
        purchase_price: Number(purchasePrice) || 0,
        selling_price: Number(sellingPrice) || 0,
        expiry_date: expiryDate || null,
        supplier_id: sid,
        reference_no: referenceNo.trim() || null,
      });
      if (ie) throw ie;

      onOpenChange(false);
      onSuccess();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add medicine & batch</DialogTitle>
          <DialogDescription>
            Creates a purchase receipt; stock updates automatically on the batch
            (new or existing batch number).
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-4">
          {formError ? (
            <p className="text-sm text-destructive" role="alert">
              {formError}
            </p>
          ) : null}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="new-product"
              checked={newProduct}
              onChange={(e) => setNewProduct(e.target.checked)}
              className="h-4 w-4 rounded border-input"
            />
            <Label htmlFor="new-product" className="font-normal">
              New medicine (not in catalog)
            </Label>
          </div>
          {newProduct ? (
            <>
              <div className="grid gap-2">
                <Label htmlFor="med-name">Medicine name *</Label>
                <Input
                  id="med-name"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="e.g. Amoxicillin 500mg"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="composition">Composition</Label>
                <Input
                  id="composition"
                  value={composition}
                  onChange={(e) => setComposition(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="schedule">Schedule type</Label>
                <Input
                  id="schedule"
                  value={scheduleType}
                  onChange={(e) => setScheduleType(e.target.value)}
                  placeholder="H, H1, OTC…"
                />
              </div>
            </>
          ) : (
            <div className="grid gap-2">
              <Label htmlFor="product">Medicine *</Label>
              <select
                id="product"
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">Select…</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="grid gap-2">
            <Label htmlFor="batch">Batch number *</Label>
            <Input
              id="batch"
              value={batchNo}
              onChange={(e) => setBatchNo(e.target.value)}
              placeholder="Manufacturer batch / lot"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="qty">Quantity *</Label>
              <Input
                id="qty"
                type="number"
                min={0.0001}
                step="any"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="expiry">Expiry date</Label>
              <Input
                id="expiry"
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="pprice">Purchase price</Label>
              <Input
                id="pprice"
                type="number"
                min={0}
                step="any"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="sprice">Selling price</Label>
              <Input
                id="sprice"
                type="number"
                min={0}
                step="any"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
              />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="supplier">Supplier (existing)</Label>
            <select
              id="supplier"
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">None</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="rounded-md border border-dashed p-3">
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              Or add supplier on the fly
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              <Input
                placeholder="Supplier name"
                value={newSupplierName}
                onChange={(e) => setNewSupplierName(e.target.value)}
              />
              <Input
                placeholder="Phone"
                value={newSupplierPhone}
                onChange={(e) => setNewSupplierPhone(e.target.value)}
              />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="ref">Purchase reference</Label>
            <Input
              id="ref"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              placeholder="PO / invoice no."
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving…" : "Save & update stock"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function StockPurchaseModal({
  open,
  onOpenChange,
  businessId,
  supabase,
  products,
  suppliers,
  onSuccess,
  initial,
}: ModalProps & { initial: InventoryBatchRow | null }) {
  const [productId, setProductId] = useState("");
  const [batchNo, setBatchNo] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [purchasePrice, setPurchasePrice] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [referenceNo, setReferenceNo] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !initial) return;
    setFormError(null);
    setProductId(initial.product_id);
    setBatchNo(initial.batch_no);
    setQuantity("1");
    setPurchasePrice(String(initial.purchase_price ?? ""));
    setSellingPrice(String(initial.selling_price ?? ""));
    setExpiryDate(initial.expiry_date ?? "");
    setSupplierId(initial.supplier_id ?? "");
    setReferenceNo("");
  }, [open, initial]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!initial) return;
    setFormError(null);
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      setFormError("Quantity must be a positive number.");
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase.from("inventory_purchases").insert({
        business_id: businessId,
        product_id: productId,
        batch_no: batchNo.trim(),
        quantity: qty,
        purchase_price: Number(purchasePrice) || 0,
        selling_price: Number(sellingPrice) || 0,
        expiry_date: expiryDate || null,
        supplier_id: supplierId || null,
        reference_no: referenceNo.trim() || null,
      });
      if (error) throw error;
      onOpenChange(false);
      onSuccess();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (!initial) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record purchase</DialogTitle>
          <DialogDescription>
            Adds quantity to batch <span className="font-mono">{initial.batch_no}</span>{" "}
            via purchase receipt (auto stock update).
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-4">
          {formError ? (
            <p className="text-sm text-destructive" role="alert">
              {formError}
            </p>
          ) : null}
          <div className="grid gap-2">
            <Label>Medicine</Label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="pbatch">Batch number</Label>
            <Input
              id="pbatch"
              value={batchNo}
              onChange={(e) => setBatchNo(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="pqty">Quantity to add *</Label>
            <Input
              id="pqty"
              type="number"
              min={0.0001}
              step="any"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label>Purchase price</Label>
              <Input
                type="number"
                min={0}
                step="any"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label>Selling price</Label>
              <Input
                type="number"
                min={0}
                step="any"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
              />
            </div>
          </div>
          <div className="grid gap-2">
            <Label>Expiry (optional refresh)</Label>
            <Input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label>Supplier</Label>
            <select
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">None</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-2">
            <Label>Reference</Label>
            <Input
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving…" : "Add stock"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

type BatchEditModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  supabase: SupabaseClient;
  suppliers: SupplierRow[];
  onSuccess: () => void;
  initial: InventoryBatchRow | null;
};

export function BatchEditModal({
  open,
  onOpenChange,
  supabase,
  suppliers,
  onSuccess,
  initial,
}: BatchEditModalProps) {
  const [expiryDate, setExpiryDate] = useState("");
  const [purchasePrice, setPurchasePrice] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [reorderPoint, setReorderPoint] = useState("10");
  const [supplierId, setSupplierId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !initial) return;
    setFormError(null);
    setExpiryDate(initial.expiry_date ?? "");
    setPurchasePrice(String(initial.purchase_price));
    setSellingPrice(String(initial.selling_price));
    setReorderPoint(String(initial.reorder_point));
    setSupplierId(initial.supplier_id ?? "");
  }, [open, initial]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!initial) return;
    setFormError(null);
    const rp = Number(reorderPoint);
    if (!Number.isFinite(rp) || rp < 0) {
      setFormError("Reorder point must be zero or positive.");
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase
        .from("inventory_batches")
        .update({
          expiry_date: expiryDate || null,
          purchase_price: Number(purchasePrice) || 0,
          selling_price: Number(sellingPrice) || 0,
          reorder_point: rp,
          supplier_id: supplierId ? supplierId : null,
        })
        .eq("id", initial.id);
      if (error) throw error;
      onOpenChange(false);
      onSuccess();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (!initial) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit batch</DialogTitle>
          <DialogDescription>
            Batch <span className="font-mono">{initial.batch_no}</span> — adjust
            expiry, pricing, reorder level, supplier. Use{" "}
            <strong>Record purchase</strong> to change quantity.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-4">
          {formError ? (
            <p className="text-sm text-destructive" role="alert">
              {formError}
            </p>
          ) : null}
          <div className="text-sm text-muted-foreground">
            On hand:{" "}
            <span className="font-medium text-foreground">
              {initial.quantity}
            </span>{" "}
            (read-only)
          </div>
          <div className="grid gap-2">
            <Label>Expiry date</Label>
            <Input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label>Purchase price</Label>
              <Input
                type="number"
                min={0}
                step="any"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label>Selling price</Label>
              <Input
                type="number"
                min={0}
                step="any"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
              />
            </div>
          </div>
          <div className="grid gap-2">
            <Label>Reorder point (low-stock alert)</Label>
            <Input
              type="number"
              min={0}
              step="any"
              value={reorderPoint}
              onChange={(e) => setReorderPoint(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label>Supplier</Label>
            <select
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">None</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving…" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
