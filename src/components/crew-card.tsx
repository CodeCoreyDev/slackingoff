import { useEffect, useState } from "react";

import { fetchCrew } from "@/lib/profiles";
import type { Profile } from "@/lib/profiles";
import { supabaseConfigured } from "@/lib/supabase";

/** A crew member's public card: banner, avatar, name in their color, bio. */
export function CrewCard({ profile }: { profile: Profile }) {
  return (
    <div className="border-ink-700 bg-ink-800 overflow-hidden rounded-lg border">
      <div
        className="from-brand-800 to-ink-700 h-16 bg-gradient-to-r bg-cover bg-center"
        style={profile.banner_url ? { backgroundImage: `url(${profile.banner_url})` } : undefined}
      />
      <div className="px-4 pb-4">
        <div
          className="bg-ink-900 -mt-7 size-14 overflow-hidden rounded-full border-3 bg-cover bg-center"
          style={{
            borderColor: profile.color,
            ...(profile.avatar_url ? { backgroundImage: `url(${profile.avatar_url})` } : {}),
          }}
        >
          {!profile.avatar_url && (
            <span className="text-ink-300 flex size-full items-center justify-center text-xl font-black">
              {profile.display_name.charAt(0).toUpperCase()}
            </span>
          )}
        </div>
        <h3 className="mt-2 truncate font-black" style={{ color: profile.color }}>
          {profile.display_name}
        </h3>
        {profile.bio && <p className="text-ink-300 mt-1 line-clamp-3 text-xs">{profile.bio}</p>}
      </div>
    </div>
  );
}

/** Loads the crew from Supabase; null while loading or when not configured. */
export function useCrew(): Profile[] | null {
  const [crew, setCrew] = useState<Profile[] | null>(null);

  useEffect(() => {
    if (!supabaseConfigured) return;
    let cancelled = false;
    fetchCrew()
      .then((list) => {
        if (!cancelled) setCrew(list);
      })
      .catch(() => {
        // Public page — fail quietly if Supabase is unreachable.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return crew;
}
