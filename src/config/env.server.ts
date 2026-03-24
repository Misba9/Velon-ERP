/**
 * Server-only secrets. Do not import from Client Components.
 * Used by API routes, Route Handlers, and `createServiceRoleClient`.
 */

import { publicEnv } from "@/config/env";

export function getSupabaseServiceRoleKey(): string {
  const k = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!k) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is missing. Add it from Supabase → Settings → API → service_role (server-only; never expose to the client)."
    );
  }
  return k;
}

/** Same project URL as NEXT_PUBLIC_SUPABASE_URL; validated when creating service client. */
export function getSupabaseProjectUrlOrThrow(): string {
  const url = publicEnv.supabase.url;
  if (!url) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL is missing. Set it from Supabase → Settings → API → Project URL."
    );
  }
  return url;
}

/** Env-based platform admin (never stored in the database). */
export function getAdminCredentials(): { email: string; password: string } | null {
  const email = process.env.ADMIN_EMAIL?.trim();
  const password = process.env.ADMIN_PASSWORD?.trim();
  if (!email || !password) return null;
  return { email, password };
}
