import type { SupabaseClient } from "@supabase/supabase-js";

export type PartnerLeadRow = {
  id: string;
  partner_id: string;
  name: string;
  phone: string | null;
  email: string | null;
  company_name: string | null;
  notes: string | null;
  status: string;
  business_id: string | null;
  deal_value: number | null;
  commission_amount: number | null;
  commission_id: string | null;
  converted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type PartnerLeaderboardRow = {
  rank: number;
  partner_id: string;
  partner_label: string;
  total_commission: number;
  commission_count: number;
};

export const LEAD_STATUSES = [
  "new",
  "contacted",
  "qualified",
  "converted",
  "lost",
] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number];

export async function loadPartnerLeads(
  supabase: SupabaseClient,
  partnerId: string
): Promise<PartnerLeadRow[]> {
  const { data, error } = await supabase
    .from("partner_leads")
    .select("*")
    .eq("partner_id", partnerId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as PartnerLeadRow[];
}

export async function loadPartnerCommissions(
  supabase: SupabaseClient,
  partnerId: string
): Promise<{ id: string; amount: number; created_at: string; business_id: string }[]> {
  const { data, error } = await supabase
    .from("commissions")
    .select("id, amount, created_at, business_id")
    .eq("partner_id", partnerId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as {
    id: string;
    amount: number;
    created_at: string;
    business_id: string;
  }[];
}

export async function loadPartnerLeaderboard(
  supabase: SupabaseClient,
  limit = 25
): Promise<PartnerLeaderboardRow[]> {
  const { data, error } = await supabase.rpc("get_partner_leaderboard", {
    p_limit: limit,
  });

  if (error) throw error;
  const rows = (data ?? []) as {
    rank: number;
    partner_id: string;
    partner_label: string;
    total_commission: number;
    commission_count: number;
  }[];
  return rows.map((r) => ({
    rank: Number(r.rank),
    partner_id: r.partner_id,
    partner_label: r.partner_label,
    total_commission: Number(r.total_commission),
    commission_count: Number(r.commission_count),
  }));
}

export function partnerDashboardStats(
  leads: PartnerLeadRow[],
  commissions: { amount: number; created_at: string }[]
) {
  const now = new Date();
  const monthStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
  );
  const mtd = commissions.filter(
    (c) => new Date(c.created_at) >= monthStart
  );
  const mtdTotal = mtd.reduce((s, c) => s + Number(c.amount), 0);
  const allTime = commissions.reduce((s, c) => s + Number(c.amount), 0);

  const byStatus = {
    new: 0,
    contacted: 0,
    qualified: 0,
    converted: 0,
    lost: 0,
  } as Record<LeadStatus, number>;

  for (const l of leads) {
    const st = l.status as LeadStatus;
    if (st in byStatus) byStatus[st] += 1;
  }

  const conversionRate =
    leads.length === 0
      ? 0
      : Math.round((byStatus.converted / leads.length) * 1000) / 10;

  return {
    leadCount: leads.length,
    openPipeline: byStatus.new + byStatus.contacted + byStatus.qualified,
    convertedCount: byStatus.converted,
    lostCount: byStatus.lost,
    conversionRate,
    mtdCommission: mtdTotal,
    allTimeCommission: allTime,
    byStatus,
  };
}
