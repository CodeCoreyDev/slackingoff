import { GENRES } from "@/lib/games";

/**
 * Game lookup via the RAWG Video Games Database API (https://rawg.io/apidocs).
 * Free key, CORS-enabled, so the browser calls it directly. Like the Supabase
 * anon key, the RAWG key ends up in the bundle — it's a rate-limited public
 * key, which is fine for a small crew tool.
 */
const key = import.meta.env.VITE_RAWG_API_KEY;

export const rawgConfigured = Boolean(key);

export interface GameSearchResult {
  id: number;
  name: string;
  released: string | null;
  image: string;
  /** RAWG genres mapped onto our preset list (unknown ones are dropped). */
  genres: string[];
}

/** RAWG genre names that differ from our preset list. */
const GENRE_ALIASES: Record<string, string> = {
  "Massively Multiplayer": "MMO",
  "Board Games": "Card",
};

function mapGenres(names: string[]): string[] {
  const mapped = names.map((n) => GENRE_ALIASES[n] ?? n);
  return mapped.filter((n) => (GENRES as readonly string[]).includes(n));
}

interface RawgGame {
  id: number;
  name: string;
  released: string | null;
  background_image: string | null;
  genres?: { name: string }[];
}

export async function searchRawg(query: string): Promise<GameSearchResult[]> {
  if (!key) throw new Error("RAWG API key is not configured");
  const url = new URL("https://api.rawg.io/api/games");
  url.searchParams.set("key", key);
  url.searchParams.set("search", query);
  url.searchParams.set("page_size", "6");
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Game lookup failed (${res.status})`);
  const data = (await res.json()) as { results?: RawgGame[] };
  return (data.results ?? []).map((g) => ({
    id: g.id,
    name: g.name,
    released: g.released,
    image: g.background_image ?? "",
    genres: mapGenres((g.genres ?? []).map((x) => x.name)),
  }));
}
