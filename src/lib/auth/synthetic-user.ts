import type { User } from "@supabase/supabase-js";

/** Minimal Supabase `User` for dev-mock sessions (no real auth.users row). */
export function createSyntheticUser(email: string): User {
  const now = new Date().toISOString();
  return {
    id: "00000000-0000-4000-8000-000000000001",
    aud: "authenticated",
    role: "authenticated",
    email,
    email_confirmed_at: now,
    phone: "",
    confirmed_at: now,
    last_sign_in_at: now,
    app_metadata: {},
    user_metadata: {},
    identities: [],
    created_at: now,
    updated_at: now,
    is_anonymous: false,
  } as User;
}
