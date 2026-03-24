"use client";

import { createClient } from "@/lib/supabase/client";
import type {
  InventoryBatchRow,
  ProductRow,
  SupplierRow,
} from "@/types/inventory";
import { useCallback, useEffect, useRef, useState } from "react";

export function usePharmacyInventory() {
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [businessLoading, setBusinessLoading] = useState(true);
  const [rows, setRows] = useState<InventoryBatchRow[]>([]);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const supabase = useRef(createClient()).current;
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const loadCatalog = useCallback(
    async (bid: string) => {
      const [{ data: p, error: pe }, { data: s, error: se }] =
        await Promise.all([
          supabase
            .from("products")
            .select("id, name, composition, schedule_type")
            .eq("business_id", bid)
            .order("name"),
          supabase
            .from("suppliers")
            .select("id, name, phone, email")
            .eq("business_id", bid)
            .order("name"),
        ]);
      if (pe) throw pe;
      if (se) throw se;
      setProducts((p ?? []) as ProductRow[]);
      setSuppliers((s ?? []) as SupplierRow[]);
    },
    [supabase]
  );

  const loadBatches = useCallback(
    async (bid: string) => {
      const { data: plist, error: perr } = await supabase
        .from("products")
        .select("id, name, composition, schedule_type")
        .eq("business_id", bid);
      if (perr) throw perr;
      const pmap = new Map(
        (plist ?? []).map((x) => [
          x.id,
          x as {
            id: string;
            name: string;
            composition: string | null;
            schedule_type: string | null;
          },
        ])
      );
      const ids = Array.from(pmap.keys());
      if (ids.length === 0) {
        setRows([]);
        return;
      }

      const { data: batches, error: berr } = await supabase
        .from("inventory_batches")
        .select(
          `
          id,
          product_id,
          batch_no,
          expiry_date,
          quantity,
          purchase_price,
          selling_price,
          reorder_point,
          supplier_id,
          created_at,
          updated_at,
          suppliers ( name, phone )
        `
        )
        .in("product_id", ids)
        .order("expiry_date", { ascending: true, nullsFirst: false });

      if (berr) throw berr;

      const merged: InventoryBatchRow[] = (batches ?? []).map((b) => {
        const pr = pmap.get(b.product_id as string);
        const supRaw = b.suppliers as
          | { name: string; phone: string | null }
          | { name: string; phone: string | null }[]
          | null;
        const sup = Array.isArray(supRaw) ? supRaw[0] ?? null : supRaw;
        return {
          id: b.id as string,
          product_id: b.product_id as string,
          batch_no: b.batch_no as string,
          expiry_date: (b.expiry_date as string | null) ?? null,
          quantity: Number(b.quantity),
          purchase_price: Number(b.purchase_price),
          selling_price: Number(b.selling_price),
          reorder_point: Number(b.reorder_point ?? 10),
          supplier_id: (b.supplier_id as string | null) ?? null,
          created_at: b.created_at as string,
          updated_at: b.updated_at as string,
          product_name: pr?.name ?? "—",
          composition: pr?.composition ?? null,
          schedule_type: pr?.schedule_type ?? null,
          supplier_name: sup?.name ?? null,
          supplier_phone: sup?.phone ?? null,
        };
      });
      setRows(merged);
    },
    [supabase]
  );

  const refresh = useCallback(async () => {
    if (!businessId) return;
    setLoading(true);
    setError(null);
    try {
      await Promise.all([loadCatalog(businessId), loadBatches(businessId)]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load inventory");
    } finally {
      setLoading(false);
    }
  }, [businessId, loadBatches, loadCatalog]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setBusinessLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user?.id) {
        if (!cancelled) {
          setBusinessId(null);
          setBusinessLoading(false);
        }
        return;
      }
      const { data, error: uerr } = await supabase
        .from("users")
        .select("business_id")
        .eq("id", user.id)
        .maybeSingle();
      if (cancelled) return;
      if (uerr) {
        setError(uerr.message);
        setBusinessLoading(false);
        return;
      }
      const bid = data?.business_id as string | null;
      setBusinessId(bid ?? null);
      setBusinessLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  useEffect(() => {
    if (!businessId) {
      setRows([]);
      setProducts([]);
      setSuppliers([]);
      setLoading(false);
      return;
    }
    void refresh();
  }, [businessId, refresh]);

  useEffect(() => {
    if (!businessId) return;

    const ch = supabase
      .channel(`pharmacy-inventory:${businessId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "inventory_batches" },
        () => {
          void loadBatches(businessId);
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "products" },
        () => {
          void refresh();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "suppliers" },
        () => {
          void refresh();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "inventory_purchases" },
        () => {
          void loadBatches(businessId);
        }
      )
      .subscribe();

    channelRef.current = ch;
    return () => {
      void supabase.removeChannel(ch);
      channelRef.current = null;
    };
  }, [businessId, loadBatches, refresh, supabase]);

  return {
    businessId,
    businessLoading,
    rows,
    products,
    suppliers,
    loading,
    error,
    refresh,
    supabase,
  };
}
