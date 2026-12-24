"use client";

import { createClient } from "@/lib/supabase/client";
import type { NathLeeProfile } from "@/lib/auth/profile";
import type { User } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useState } from "react";

type AuthState = {
  user: User | null;
  profile: NathLeeProfile | null;
  loading: boolean;
  error: string | null;
  signOut: () => Promise<void>;
};

const Context = createContext<AuthState | null>(null);

export function SupabaseAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<NathLeeProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let sequence = 0;
    const supabase = createClient();

    const load = async (nextUser: User | null) => {
      const request = ++sequence;
      setUser(nextUser);
      setProfile(null);
      setError(null);
      if (!nextUser) {
        setLoading(false);
        return;
      }
      setLoading(true);
      const { data, error: profileError } = await supabase
        .from("profiles")
        .select("id,email,display_name,username,avatar_url,role,created_at,updated_at")
        .eq("id", nextUser.id)
        .maybeSingle();
      if (!active || request !== sequence) return;
      if (profileError) setError("Your NathLee member profile could not be loaded.");
      else if (!data) setError("Your sign-in succeeded, but your NathLee profile is missing. Please contact support.");
      else setProfile(data as NathLeeProfile);
      setLoading(false);
    };

    void supabase.auth.getUser().then(({ data, error: authError }) => {
      if (authError) {
        if (!active) return;
        setError("Your session could not be verified. Please sign in again.");
        setLoading(false);
      } else {
        void load(data.user);
      }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      void load(session?.user ?? null);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const signOut = useCallback(async () => {
    const { error: signOutError } = await createClient().auth.signOut();
    if (signOutError) throw signOutError;
    window.location.assign("/login");
  }, []);

  return <Context.Provider value={{ user, profile, loading, error, signOut }}>{children}</Context.Provider>;
}

export function useSupabaseAuth() {
  const value = useContext(Context);
  if (!value) throw new Error("useSupabaseAuth must be used inside SupabaseAuthProvider.");
  return value;
}
