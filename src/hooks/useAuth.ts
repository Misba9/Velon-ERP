"use client";

import { createClient } from "@/lib/supabase/client";
import { parseUserRole, type UserRole } from "@/types/roles";
import type { Session, User } from "@supabase/supabase-js";
import { useEffect, useRef, useState } from "react";

type UseAuthState = {
  user: User | null;
  session: Session | null;
  loading: boolean;
  role: UserRole | null;
  business_id: string | null;
  error: string | null;
};

export function useAuth(): UseAuthState {
  const supabase = useRef(createClient()).current;
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<UserRole | null>(null);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    let requestId = 0;

    const resetProfileState = () => {
      setRole(null);
      setBusinessId(null);
    };

    const loadProfile = async (userId: string) => {
      const currentRequest = ++requestId;
      const { data, error } = await supabase
        .from("profiles")
        .select("role, business_id")
        .eq("id", userId)
        .maybeSingle();

      if (!mounted || currentRequest !== requestId) return;

      if (error || !data) {
        resetProfileState();
        setError(error?.message ?? "Profile not found");
        return;
      }

      setRole(parseUserRole(data.role));
      setBusinessId((data.business_id as string | null) ?? null);
      setError(null);
    };

    const syncFromSession = async (nextSession: Session | null) => {
      if (!mounted) return;

      setSession(nextSession);
      const nextUser = nextSession?.user ?? null;
      setUser(nextUser);

      if (!nextUser) {
        resetProfileState();
        setError(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      await loadProfile(nextUser.id);
      if (mounted) setLoading(false);
    };

    const init = async () => {
      setLoading(true);
      try {
        const {
          data: { session: currentSession },
          error: sessionError,
        } = await supabase.auth.getSession();
        if (sessionError) {
          setError(sessionError.message);
          setLoading(false);
          return;
        }
        await syncFromSession(currentSession);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not load session");
        setLoading(false);
      }
    };

    void init();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      void syncFromSession(currentSession);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  return {
    user,
    session,
    loading,
    role,
    business_id: businessId,
    error,
  };
}
