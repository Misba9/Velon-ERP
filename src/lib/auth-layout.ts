import { createClient } from "@/lib/supabase/server";
import { getRoleForUser } from "@/lib/supabase/profile";
import type { UserRole } from "@/types/roles";

export async function requireAllowedRoles(allowed: UserRole[]) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { supabase, user: null, role: null as UserRole | null };
  }

  const role = await getRoleForUser(supabase, user);
  if (role === null || !allowed.includes(role)) {
    return { supabase, user, role: null as UserRole | null };
  }

  return { supabase, user, role };
}
