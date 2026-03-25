"use client";

import { createClient } from "@/lib/supabase/client";
import type { Session, User } from "@supabase/supabase-js";
import { useEffect, useRef, useState } from "react";

export type UseAuthState = {
  user: User | null;
  session: Session | null;
  loading: boolean;
};

/**
 * Supabase session only — no profile fetch. Consumers that need `role` / `business_id`
 * should load from `profiles` when `user` is present.
 */
export function useAuth(): UseAuthState {
  const supabase = useRef(createClient()).current;
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const applySession = (nextSession: Session | null) => {
      if (!mounted) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setLoading(false);
    };

    void (async () => {
      const {
        data: { session: currentSession },
        error,
      } = await supabase.auth.getSession();
      if (!mounted) return;
      if (error) {
        applySession(null);
        return;
      }
      applySession(currentSession);
    })();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      applySession(currentSession);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  return { user, session, loading };
}
