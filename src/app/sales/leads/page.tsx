import { AddLeadDialog } from "@/components/partner/add-lead-dialog";
import { PartnerLeadsTable } from "@/components/partner/partner-leads-table";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { loadPartnerLeads } from "@/lib/supabase/partner-data";
import { createClient } from "@/lib/supabase/server";

export default async function PartnerLeadsPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const leads = await loadPartnerLeads(supabase, user.id).catch(() => []);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Leads
          </h1>
          <p className="text-muted-foreground">
            Add prospects, move them through your pipeline, and convert with the
            clinic&apos;s business ID to calculate commission.
          </p>
        </div>
        <AddLeadDialog />
      </div>

      <Card className="border-border/80 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Pipeline</CardTitle>
          <CardDescription>
            Status updates save immediately. Conversion creates a row in{" "}
            <code className="rounded bg-muted px-1">commissions</code> and locks
            the lead.
          </CardDescription>
        </CardHeader>
        <div className="px-6 pb-6">
          <PartnerLeadsTable leads={leads} />
        </div>
      </Card>
    </div>
  );
}
