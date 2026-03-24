"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { PATHS } from "@/lib/paths";
import { LEAD_STATUSES, type LeadStatus } from "@/lib/supabase/partner-data";

function isLeadStatus(s: string): s is LeadStatus {
  return (LEAD_STATUSES as readonly string[]).includes(s);
}

function revalidatePartnerPaths() {
  revalidatePath(PATHS.sales.dashboard);
  revalidatePath(PATHS.sales.leads);
}

export async function createPartnerLead(formData: FormData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };

  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Name is required" };

  const phone = String(formData.get("phone") ?? "").trim() || null;
  const email = String(formData.get("email") ?? "").trim() || null;
  const company_name = String(formData.get("company_name") ?? "").trim() || null;
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const dealRaw = String(formData.get("deal_value") ?? "").trim();
  let deal_value: number | null = null;
  if (dealRaw.length > 0) {
    const n = Number(dealRaw);
    if (Number.isNaN(n) || n < 0) return { error: "Invalid deal value" };
    deal_value = n;
  }

  const { error } = await supabase.from("partner_leads").insert({
    partner_id: user.id,
    name,
    phone,
    email,
    company_name,
    notes,
    deal_value,
    status: "new",
  });

  if (error) return { error: error.message };
  revalidatePartnerPaths();
  return { ok: true };
}

export async function updateLeadStatus(leadId: string, status: string) {
  if (!isLeadStatus(status)) return { error: "Invalid status" };
  if (status === "converted") {
    return { error: "Use the convert flow to mark converted" };
  }

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };

  const { data: row, error: fetchErr } = await supabase
    .from("partner_leads")
    .select("id, status")
    .eq("id", leadId)
    .eq("partner_id", user.id)
    .maybeSingle();

  if (fetchErr || !row) return { error: "Lead not found" };
  if (row.status === "converted") return { error: "Cannot change converted lead" };

  const { error } = await supabase
    .from("partner_leads")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", leadId)
    .eq("partner_id", user.id);

  if (error) return { error: error.message };
  revalidatePartnerPaths();
  return { ok: true };
}

export async function convertPartnerLead(
  leadId: string,
  businessId: string,
  dealValue: string | null
) {
  const bid = businessId.trim();
  if (!/^[0-9a-f-]{36}$/i.test(bid)) return { error: "Invalid business ID" };

  let deal: number | null = null;
  if (dealValue && dealValue.trim()) {
    const n = Number(dealValue);
    if (Number.isNaN(n) || n < 0) return { error: "Invalid deal value" };
    deal = n;
  }

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };

  const { data: commId, error } = await supabase.rpc("convert_partner_lead", {
    p_lead_id: leadId,
    p_business_id: bid,
    p_deal_value: deal,
  });

  if (error) return { error: error.message };
  if (!commId) return { error: "Conversion failed" };

  revalidatePartnerPaths();
  revalidatePath(PATHS.sales.earnings);
  return { ok: true, commissionId: commId as string };
}
