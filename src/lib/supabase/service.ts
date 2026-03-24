import { getSupabaseProjectUrlOrThrow, getSupabaseServiceRoleKey } from "@/config/env.server";
import { createClient } from "@supabase/supabase-js";

/** Server-only: webhooks and trusted jobs. Never import in client code. */
export function createServiceRoleClient() {
  const url = getSupabaseProjectUrlOrThrow();
  const key = getSupabaseServiceRoleKey();
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
