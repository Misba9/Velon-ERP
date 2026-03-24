import type { Session, User } from "@supabase/supabase-js";
import { create } from "zustand";
import { parseUserRole, type UserRole } from "@/types/roles";

type AuthState = {
  user: User | null;
  session: Session | null;
  role: UserRole;
  setSession: (session: Session | null) => void;
  setRole: (role: UserRole) => void;
  clear: () => void;
};

function roleFromUserMetadata(user: User | null): UserRole {
  if (!user) return "staff";
  return parseUserRole(user.user_metadata?.role);
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  session: null,
  role: "staff",
  setSession: (session) =>
    set({
      session,
      user: session?.user ?? null,
      role: roleFromUserMetadata(session?.user ?? null),
    }),
  setRole: (role) => set({ role }),
  clear: () => set({ user: null, session: null, role: "staff" }),
}));
