import type { PartnerLeaderboardRow } from "@/lib/supabase/partner-data";
import { cn } from "@/lib/utils";
import { Trophy } from "lucide-react";

const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

export function PartnerLeaderboard({
  rows,
  currentPartnerId,
  compact,
}: {
  rows: PartnerLeaderboardRow[];
  currentPartnerId: string;
  compact?: boolean;
}) {
  if (rows.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No commission payouts yet. Convert a lead to appear on the board.
      </p>
    );
  }

  const limit = compact ? 8 : rows.length;
  const slice = rows.slice(0, limit);

  return (
    <div className="overflow-x-auto rounded-lg border border-border/80">
      <table className="w-full text-left text-sm">
        <thead className="border-b bg-muted/40 text-xs font-medium text-muted-foreground">
          <tr>
            <th className="px-4 py-3 w-14">#</th>
            <th className="px-4 py-3">Partner</th>
            <th className="px-4 py-3 text-right">Conversions</th>
            <th className="px-4 py-3 text-right">Earned</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {slice.map((r) => {
            const mine = r.partner_id === currentPartnerId;
            return (
              <tr
                key={r.partner_id}
                className={cn(
                  "bg-card/50",
                  mine && "bg-primary/5 ring-1 ring-inset ring-primary/20"
                )}
              >
                <td className="px-4 py-3 tabular-nums text-muted-foreground">
                  {r.rank <= 3 ? (
                    <span className="inline-flex items-center gap-1">
                      <Trophy
                        className={cn(
                          "h-3.5 w-3.5",
                          r.rank === 1 && "text-amber-500",
                          r.rank === 2 && "text-slate-400",
                          r.rank === 3 && "text-amber-700/70"
                        )}
                      />
                      {r.rank}
                    </span>
                  ) : (
                    r.rank
                  )}
                </td>
                <td className="px-4 py-3">
                  <span className="font-medium">{r.partner_label}</span>
                  {mine ? (
                    <span className="ml-2 text-xs text-primary">You</span>
                  ) : null}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {r.commission_count}
                </td>
                <td className="px-4 py-3 text-right font-medium tabular-nums">
                  {inr(r.total_commission)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
