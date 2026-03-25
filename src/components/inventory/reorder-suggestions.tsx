"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";
import { getReorderSuggestions } from "@/lib/services/inventory.service";
import type { ReorderSuggestion } from "@/lib/services/inventory.service";
import { Lightbulb, Loader2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

export function ReorderSuggestionsCard({
  businessId,
  refreshKey,
}: {
  businessId: string;
  refreshKey?: number;
}) {
  const [items, setItems] = useState<ReorderSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = createClient();
      const rows = await getReorderSuggestions(supabase, businessId, 8);
      setItems(rows);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load suggestions");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  if (loading && items.length === 0) {
    return (
      <Card className="border-border/60">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Lightbulb className="h-5 w-5 text-amber-500" />
            Reorder suggestions
          </CardTitle>
          <CardDescription>Based on last 30 days of posted sales</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading…
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle className="text-lg">Reorder suggestions</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-destructive">{error}</p>
        </CardContent>
      </Card>
    );
  }

  if (items.length === 0) {
    return (
      <Card className="border-dashed border-border/60 bg-muted/10">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Lightbulb className="h-5 w-5 text-muted-foreground" />
            Reorder suggestions
          </CardTitle>
          <CardDescription>
            No restock hints yet — add sales history or lower stock to see
            suggestions.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-card to-amber-500/[0.03] dark:to-amber-500/[0.06]">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Lightbulb className="h-5 w-5 text-amber-500" />
          Reorder suggestions
        </CardTitle>
        <CardDescription>
          Auto-calculated from 30-day velocity and reorder points (target ~21 days
          cover)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {items.map((s) => (
            <li
              key={s.productId}
              className="rounded-lg border border-border/50 bg-background/60 px-3 py-2.5 text-sm"
            >
              <p className="font-medium leading-snug">{s.productName}</p>
              <p className="mt-1 text-primary">
                Order ~{Math.ceil(s.suggestedQty)} units
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">{s.rationale}</p>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
