import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getUserProfile } from "@/lib/supabase/profile";
import { getSubscriptionAccessState } from "@/lib/auth/subscription-access";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { role, businessId } = await getUserProfile(supabase, user);
  if (role !== "business_owner" && role !== "staff") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const access = await getSubscriptionAccessState(supabase, businessId);

  return NextResponse.json({ access });
}

