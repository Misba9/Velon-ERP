import type { SupabaseClient, User } from "@supabase/supabase-js";
import { parseUserRole, type UserRole } from "@/types/roles";

export type AuthProfile = {
  id: string;
  email: string | null;
  role: UserRole;
  businessId: string | null;
};

type EnsureProfileOptions = {
  role?: UserRole;
  businessId?: string | null;
  fullName?: string | null;
};

export async function ensureProfileForAuthUser(
  supabase: SupabaseClient,
  user: Pick<User, "id" | "email">,
  options: EnsureProfileOptions = {}
): Promise<AuthProfile | null> {
  const userForProfile: Pick<User, "id" | "email" | "user_metadata"> = {
    id: user.id,
    email: user.email,
    user_metadata: (user as User).user_metadata ?? {},
  };
  const existing = await getProfileForAuthUser(supabase, userForProfile);
  if (existing) return existing;

  const role = options.role ?? "business_owner";
  const payload = {
    id: user.id,
    email: user.email ?? null,
    role,
    business_id: options.businessId ?? null,
    full_name: options.fullName ?? null,
  };

  const { error } = await supabase
    .from("profiles")
    .upsert(payload, { onConflict: "id" });
  if (error) return null;

  return getProfileForAuthUser(supabase, userForProfile);
}

export async function getProfileForAuthUser(
  supabase: SupabaseClient,
  user: Pick<User, "id" | "email" | "user_metadata">
): Promise<AuthProfile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, role, business_id")
    .eq("id", user.id)
    .maybeSingle();

  if (!error && data?.id) {
    return {
      id: data.id as string,
      email: (data.email as string | null) ?? user.email ?? null,
      role: parseUserRole(data.role),
      businessId: (data.business_id as string | null) ?? null,
    };
  }

  return null;
}

export async function getUserProfile(
  supabase: SupabaseClient,
  user: Pick<User, "id" | "email" | "user_metadata">
): Promise<{ role: UserRole; businessId: string | null }> {
  // Primary source for login flow: profiles table.
  const profile = await getProfileForAuthUser(supabase, user);
  if (profile) {
    return { role: profile.role, businessId: profile.businessId };
  }

  // Compatibility fallback for older setups.
  const { data, error } = await supabase
    .from("users")
    .select("role, business_id")
    .eq("id", user.id)
    .maybeSingle();
  if (!error && data?.role) {
    return {
      role: parseUserRole(data.role),
      businessId: (data.business_id as string | null) ?? null,
    };
  }

  // Fallback for older datasets/dev; prefer `users` table in normal flow.
  return {
    role: parseUserRole(user.user_metadata?.role),
    businessId: null,
  };
}

export async function getRoleForUser(
  supabase: SupabaseClient,
  user: Pick<User, "id" | "email" | "user_metadata">
): Promise<UserRole | null> {
  const { data } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (data?.role === "admin") return "admin";
  if (data?.role === "business_owner") return "business_owner";
  if (data?.role === "sales_partner") return "sales_partner";
  if (data?.role === "staff") return "staff";
  return null;
}

export async function getBusinessIdForUser(
  supabase: SupabaseClient,
  userId: string
): Promise<string | null> {
  const { data } = await supabase
    .from("users")
    .select("business_id")
    .eq("id", userId)
    .maybeSingle();
  return (data?.business_id as string | null) ?? null;
}
