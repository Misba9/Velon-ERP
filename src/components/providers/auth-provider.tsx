"use client";

import { createClient } from "@/lib/supabase/client";
import { getRoleForUser } from "@/lib/supabase/profile";
import { useAuthStore } from "@/stores/auth-store";
import type { Session } from "@supabase/supabase-js";
import { useEffect } from "react";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const supabase = createClient();
    let mounted = true;

    async function syncSession(session: Session | null) {
      useAuthStore.getState().setSession(session);
      if (!session?.user || !mounted) return;
      const role = await getRoleForUser(supabase, session.user);
      if (mounted) useAuthStore.getState().setRole(role ?? "business_owner");
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      void syncSession(session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      void syncSession(session);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  return <>{children}</>;
}
