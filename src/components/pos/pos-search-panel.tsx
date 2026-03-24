"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import {
  fetchSuggestedPrices,
  sanitizeIlikeTerm,
} from "@/lib/pos-utils";
import type { PosProductHit } from "@/types/pos";
import { Loader2, Search } from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

export function PosSearchPanel({
  businessId,
  inputRef,
  onAddProduct,
}: {
  businessId: string;
  inputRef: React.RefObject<HTMLInputElement>;
  onAddProduct: (hit: PosProductHit) => void;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<PosProductHit[]>([]);
  const [sel, setSel] = useState(0);
  const [loading, setLoading] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const runSearch = useCallback(
    async (term: string) => {
      if (!businessId) return;
      const t = term.trim();
      if (t.length < 1) {
        setResults([]);
        setSel(0);
        return;
      }
      setLoading(true);
      try {
        const { data: exactBc } = await supabase
          .from("products")
          .select("id, name, barcode, composition")
          .eq("business_id", businessId)
          .eq("barcode", t)
          .limit(15);

        let rows = exactBc ?? [];
        if (rows.length === 0) {
          const safe = sanitizeIlikeTerm(t);
          const { data: nameHits } = await supabase
            .from("products")
            .select("id, name, barcode, composition")
            .eq("business_id", businessId)
            .ilike("name", `%${safe}%`)
            .limit(25);
          rows = nameHits ?? [];
        }

        if (rows.length === 0) {
          const safe = sanitizeIlikeTerm(t);
          const { data: bcPartial } = await supabase
            .from("products")
            .select("id, name, barcode, composition")
            .eq("business_id", businessId)
            .not("barcode", "is", null)
            .ilike("barcode", `%${safe}%`)
            .limit(15);
          rows = bcPartial ?? [];
        }

        const ids = rows.map((r) => r.id as string);
        const prices = await fetchSuggestedPrices(supabase, ids);
        const enriched: PosProductHit[] = rows.map((r) => ({
          id: r.id as string,
          name: r.name as string,
          barcode: (r.barcode as string | null) ?? null,
          composition: (r.composition as string | null) ?? null,
          suggestedPrice: prices[r.id as string] ?? 0,
        }));
        setResults(enriched);
        setSel(0);
      } finally {
        setLoading(false);
      }
    },
    [businessId, supabase]
  );

  useEffect(() => {
    const id = setTimeout(() => void runSearch(q), 200);
    return () => clearTimeout(id);
  }, [q, runSearch]);

  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-idx="${sel}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [sel, results]);

  function addSelected() {
    const hit = results[sel];
    if (hit) onAddProduct(hit);
  }

  function onSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSel((i) => Math.min(i + 1, Math.max(0, results.length - 1)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSel((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      addSelected();
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor="pos-search" className="text-base font-semibold">
          Medicine search
        </Label>
        <span className="hidden text-xs text-muted-foreground sm:inline">
          <kbd className="rounded border bg-muted px-1">/</kbd> focus ·{" "}
          <kbd className="rounded border bg-muted px-1">↑</kbd>
          <kbd className="rounded border bg-muted px-1">↓</kbd> ·{" "}
          <kbd className="rounded border bg-muted px-1">Enter</kbd> add
        </span>
      </div>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={inputRef}
          id="pos-search"
          className="h-11 pl-9 text-base"
          placeholder="Name or scan barcode…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onSearchKeyDown}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
        />
      </div>
      <div
        ref={listRef}
        className="min-h-[200px] flex-1 overflow-y-auto rounded-md border bg-muted/20"
        role="listbox"
        aria-label="Search results"
      >
        {loading ? (
          <div className="flex items-center justify-center gap-2 p-8 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Searching…
          </div>
        ) : results.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted-foreground">
            {q.trim() ? "No matches." : "Type a name or barcode to search."}
          </p>
        ) : (
          <ul className="divide-y">
            {results.map((r, i) => (
              <li key={r.id}>
                <button
                  type="button"
                  data-idx={i}
                  role="option"
                  aria-selected={i === sel}
                  className={`flex w-full flex-col gap-0.5 px-3 py-3 text-left text-sm transition-colors hover:bg-muted/80 ${
                    i === sel ? "bg-primary/10 ring-1 ring-inset ring-primary/30" : ""
                  }`}
                  onClick={() => {
                    setSel(i);
                    onAddProduct(r);
                  }}
                >
                  <span className="font-medium">{r.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {r.barcode ? `Barcode ${r.barcode} · ` : ""}
                    Suggested ₹{r.suggestedPrice.toFixed(2)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
