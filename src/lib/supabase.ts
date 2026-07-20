import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/**
 * Null when the env vars aren't set (fresh checkout, or CI without secrets).
 * The admin section renders a setup notice instead of crashing, so the public
 * site always works even before Supabase is configured.
 */
export const supabase: SupabaseClient | null = url && anonKey ? createClient(url, anonKey) : null;

export const supabaseConfigured = supabase !== null;
