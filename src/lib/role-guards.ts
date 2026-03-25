import type { SupabaseClient } from "@supabase/supabase-js";
import type { User } from "@supabase/supabase-js";
import { getRoleForUser } from "@/lib/supabase/profile";
import type { UserRole } from "@/types/roles";

export function hasUser(user: User | null): user is User {
  return Boolean(user);
}

export async function getAllowedRole(
  supabase: SupabaseClient,
  user: User | null,
  allowed: UserRole[]
): Promise<UserRole | null> {
  if (!user) return null;
  const role = await getRoleForUser(supabase, user);
  if (role === null || !allowed.includes(role)) return null;
  return role;
}
