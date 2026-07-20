import { supabase } from "@/lib/supabase";

export const GAME_STATUSES = ["idea", "up_next", "recorded", "dropped"] as const;
export type GameStatus = (typeof GAME_STATUSES)[number];

export const STATUS_LABELS: Record<GameStatus, string> = {
  idea: "Idea",
  up_next: "Up Next",
  recorded: "Recorded",
  dropped: "Dropped",
};

export const STATUS_STYLES: Record<GameStatus, string> = {
  idea: "bg-ink-700 text-ink-100",
  up_next: "bg-brand-600 text-brand-100",
  recorded: "bg-green-500/20 text-green-400",
  dropped: "bg-ink-800 text-ink-300 line-through",
};

/**
 * Preset genre list. Mostly aligned with RAWG's genre names so API lookups
 * map cleanly, plus the tags that matter for channel content (Horror, Co-op…).
 */
export const GENRES = [
  "Action",
  "Adventure",
  "Arcade",
  "Battle Royale",
  "Card",
  "Casual",
  "Co-op",
  "Family",
  "Fighting",
  "Horror",
  "Indie",
  "MMO",
  "Party",
  "Platformer",
  "Puzzle",
  "RPG",
  "Racing",
  "Roguelike",
  "Sandbox",
  "Shooter",
  "Simulation",
  "Sports",
  "Strategy",
  "Survival",
] as const;
export type Genre = (typeof GENRES)[number];

export interface Game {
  id: string;
  title: string;
  platform: string;
  genres: string[];
  /** Profile ids of crew members who want to play this on the channel. */
  interested: string[];
  status: GameStatus;
  notes: string;
  image_url: string;
  created_at: string;
}

export type NewGame = Omit<Game, "id" | "created_at">;

function client() {
  if (!supabase) throw new Error("Supabase is not configured");
  return supabase;
}

export async function fetchGames(): Promise<Game[]> {
  const { data, error } = await client()
    .from("games")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as Game[];
}

export async function addGame(game: NewGame): Promise<Game> {
  const { data, error } = await client().from("games").insert(game).select().single();
  if (error) throw error;
  return data as Game;
}

export async function updateGame(
  id: string,
  patch: Partial<Pick<Game, "status" | "interested">>,
): Promise<void> {
  const { error } = await client().from("games").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteGame(id: string): Promise<void> {
  const { error } = await client().from("games").delete().eq("id", id);
  if (error) throw error;
}
