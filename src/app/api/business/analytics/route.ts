import {
  loadAnalyticsBundle,
  parseAnalyticsRange,
} from "@/lib/services/analytics.service";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const range = parseAnalyticsRange(searchParams.get("range"));

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: userRow } = await supabase
    .from("users")
    .select("business_id")
    .eq("id", user.id)
    .maybeSingle();

  const businessId = (userRow?.business_id as string | null) ?? null;
  if (!businessId) {
    return NextResponse.json({ error: "No business linked" }, { status: 400 });
  }

  const bundle = await loadAnalyticsBundle(supabase, businessId, range);
  return NextResponse.json(bundle);
}
