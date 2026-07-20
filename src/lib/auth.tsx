import type { Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";

import { fetchProfile } from "@/lib/profiles";
import type { Profile } from "@/lib/profiles";
import { supabase } from "@/lib/supabase";

/** Tracks the Supabase auth session. `loading` covers the initial restore. */
export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(supabase !== null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
    });
    return () => subscription.unsubscribe();
  }, []);

  return { session, loading };
}

/** The signed-in user's profile, or null while signed out / still loading. */
export function useMyProfile(): Profile | null {
  const { session } = useSession();
  const userId = session?.user.id ?? null;
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    if (!userId) {
      setProfile(null);
      return;
    }
    let cancelled = false;
    fetchProfile(userId)
      .then((p) => {
        if (!cancelled) setProfile(p);
      })
      .catch(() => {
        // Nav chrome only — fail quietly.
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  return profile;
}

export async function signIn(email: string, password: string): Promise<string | null> {
  if (!supabase) return "Supabase is not configured";
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return error ? error.message : null;
}

/**
 * Create an account. The username is passed as signup metadata, where the
 * database trigger picks it up to create the profile row. Returns
 * needsConfirmation when Supabase requires an email confirmation first.
 */
export async function signUp(
  email: string,
  password: string,
  username: string,
): Promise<{ error: string | null; needsConfirmation: boolean }> {
  if (!supabase) return { error: "Supabase is not configured", needsConfirmation: false };
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { username } },
  });
  if (error) return { error: error.message, needsConfirmation: false };
  return { error: null, needsConfirmation: !data.session };
}

export async function signOut(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}
