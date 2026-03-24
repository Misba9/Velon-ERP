"use client";

import { updateLeadStatus } from "@/lib/actions/partner-leads";
import {
  LEAD_STATUSES,
  type LeadStatus,
  type PartnerLeadRow,
} from "@/lib/supabase/partner-data";
import { Button } from "@/components/ui/button";
import { ConvertLeadDialog } from "@/components/partner/convert-lead-dialog";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

const inr = (n: number | null) =>
  n == null
    ? "—"
    : new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
      }).format(n);

function StatusSelect({
  lead,
  disabled,
}: {
  lead: PartnerLeadRow;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function onChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const next = e.target.value as LeadStatus;
    if (next === lead.status) return;
    startTransition(async () => {
      await updateLeadStatus(lead.id, next);
      router.refresh();
    });
  }

  return (
    <select
      className="h-9 max-w-[140px] rounded-md border border-input bg-background px-2 text-xs"
      value={lead.status}
      disabled={disabled || pending || lead.status === "converted"}
      onChange={onChange}
    >
      {LEAD_STATUSES.filter((s) => s !== "converted").map((s) => (
        <option key={s} value={s}>
          {s.charAt(0).toUpperCase() + s.slice(1)}
        </option>
      ))}
      {lead.status === "converted" ? (
        <option value="converted">converted</option>
      ) : null}
    </select>
  );
}

export function PartnerLeadsTable({ leads }: { leads: PartnerLeadRow[] }) {
  if (leads.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        No leads yet. Add your first prospect to start tracking conversions.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border/80">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="border-b bg-muted/40 text-xs font-medium text-muted-foreground">
          <tr>
            <th className="px-4 py-3">Lead</th>
            <th className="px-4 py-3">Contact</th>
            <th className="px-4 py-3">Deal</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Commission</th>
            <th className="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {leads.map((lead) => (
            <tr key={lead.id} className="bg-card/50">
              <td className="px-4 py-3">
                <p className="font-medium">{lead.name}</p>
                {lead.company_name ? (
                  <p className="text-xs text-muted-foreground">
                    {lead.company_name}
                  </p>
                ) : null}
              </td>
              <td className="px-4 py-3 text-muted-foreground">
                <div className="text-xs">
                  {lead.phone ?? "—"}
                  {lead.email ? (
                    <div className="truncate max-w-[180px]">{lead.email}</div>
                  ) : null}
                </div>
              </td>
              <td className="px-4 py-3 tabular-nums text-muted-foreground">
                {inr(lead.deal_value)}
              </td>
              <td className="px-4 py-3">
                <StatusSelect lead={lead} />
              </td>
              <td className="px-4 py-3 tabular-nums">
                {lead.status === "converted" ? (
                  <span className="text-emerald-700 dark:text-emerald-400">
                    {inr(lead.commission_amount)}
                  </span>
                ) : (
                  "—"
                )}
              </td>
              <td className="px-4 py-3 text-right">
                {lead.status !== "converted" ? (
                  <ConvertLeadDialog lead={lead} />
                ) : (
                  <Button variant="ghost" size="sm" disabled>
                    Done
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
