import { supabase } from "@/lib/supabase";

export type Role = "crew" | "admin" | "fan";

export const ROLE_LABELS: Record<Role, string> = {
  crew: "Crew",
  admin: "Admin",
  fan: "Fan",
};

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  /** Hex color (#rrggbb) the member picked for their tag. */
  color: string;
  role: Role;
  avatar_url: string;
  banner_url: string;
  bio: string;
  created_at: string;
}

/** The columns a user is allowed to edit on their own profile. */
export type ProfilePatch = Partial<
  Pick<Profile, "display_name" | "color" | "avatar_url" | "banner_url" | "bio">
>;

export function canManageGames(profile: Profile | null): boolean {
  return profile?.role === "crew" || profile?.role === "admin";
}

function client() {
  if (!supabase) throw new Error("Supabase is not configured");
  return supabase;
}

export async function fetchProfile(id: string): Promise<Profile | null> {
  const { data, error } = await client().from("profiles").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data as Profile | null;
}

/** Crew members, oldest first — these are the tags shown on the game list. */
export async function fetchCrew(): Promise<Profile[]> {
  const { data, error } = await client()
    .from("profiles")
    .select("*")
    .eq("role", "crew")
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data as Profile[];
}

export async function updateProfile(id: string, patch: ProfilePatch): Promise<Profile> {
  const { data, error } = await client()
    .from("profiles")
    .update(patch)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data as Profile;
}

/**
 * Upload an avatar/banner to the public "profiles" bucket and return its URL.
 * Files live under <user-id>/… — storage policies only let you write there.
 */
export async function uploadProfileImage(
  userId: string,
  kind: "avatar" | "banner",
  file: File,
): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "png";
  const path = `${userId}/${kind}-${Date.now()}.${ext}`;
  const { error } = await client().storage.from("profiles").upload(path, file, { upsert: true });
  if (error) throw error;
  return client().storage.from("profiles").getPublicUrl(path).data.publicUrl;
}
