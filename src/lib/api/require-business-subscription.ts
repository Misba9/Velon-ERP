import { getSubscriptionAccessState } from "@/lib/auth/subscription-access";
import { createClient } from "@/lib/supabase/server";
import {
  getBusinessIdForUser,
  getRoleForUser,
} from "@/lib/supabase/profile";
import type { User } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

/**
 * For business-scoped API routes: require Supabase session and active subscription
 * when the caller is a business user.
 */
export async function requireActiveBusinessSubscription(): Promise<
  | { ok: true; supabase: ReturnType<typeof createClient>; user: User }
  | { error: NextResponse }
> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  const role = await getRoleForUser(supabase, user);
  if (role !== "business_owner" && role !== "staff") {
    return { ok: true, supabase, user };
  }

  const businessId = await getBusinessIdForUser(supabase, user.id);
  const sub = await getSubscriptionAccessState(supabase, businessId);
  if (sub !== "active") {
    return {
      error: NextResponse.json(
        { error: "Active subscription required" },
        { status: 402 }
      ),
    };
  }

  return { ok: true, supabase, user };
}
