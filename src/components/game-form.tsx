import { Search } from "lucide-react";
import { useState } from "react";

import { ProfileChip } from "@/components/profile-badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/field";
import { GAME_STATUSES, GENRES, STATUS_LABELS } from "@/lib/games";
import type { GameStatus, NewGame } from "@/lib/games";
import type { Profile } from "@/lib/profiles";
import { rawgConfigured, searchRawg } from "@/lib/rawg";
import type { GameSearchResult } from "@/lib/rawg";
import { cn } from "@/lib/utils";

export function GameForm({
  crew,
  onSubmit,
}: {
  crew: Profile[];
  onSubmit: (game: NewGame) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState("");
  const [genres, setGenres] = useState<string[]>([]);
  const [interested, setInterested] = useState<string[]>([]);
  const [status, setStatus] = useState<GameStatus>("idea");
  const [notes, setNotes] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GameSearchResult[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  async function handleSearch() {
    const q = query.trim();
    if (!q || searching) return;
    setSearching(true);
    setSearchError(null);
    try {
      setResults(await searchRawg(q));
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : "Lookup failed");
    } finally {
      setSearching(false);
    }
  }

  function applyResult(r: GameSearchResult) {
    setTitle(r.name);
    setImageUrl(r.image);
    setGenres(r.genres);
    setResults(null);
    setQuery("");
  }

  function toggleGenre(genre: string) {
    setGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre],
    );
  }

  function toggleInterest(profileId: string) {
    setInterested((prev) =>
      prev.includes(profileId) ? prev.filter((m) => m !== profileId) : [...prev, profileId],
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        title: title.trim(),
        platform: platform.trim(),
        genres,
        interested,
        status,
        notes: notes.trim(),
        image_url: imageUrl,
      });
      setTitle("");
      setPlatform("");
      setGenres([]);
      setInterested([]);
      setNotes("");
      setStatus("idea");
      setImageUrl("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add game");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* API lookup — prefills the form; everything stays manually editable. */}
      {rawgConfigured ? (
        <div className="border-ink-700 bg-ink-950/50 rounded-md border p-3">
          <Label htmlFor="game-search">Look up a game</Label>
          <div className="flex gap-2">
            <Input
              id="game-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleSearch();
                }
              }}
              placeholder="Search RAWG for cover art + genres…"
            />
            <Button
              variant="secondary"
              onClick={() => void handleSearch()}
              disabled={searching || !query.trim()}
            >
              <Search className="size-4" />
              {searching ? "…" : "Search"}
            </Button>
          </div>
          {searchError && <p className="mt-2 text-sm text-red-400">{searchError}</p>}
          {results && (
            <ul className="mt-3 space-y-1">
              {results.length === 0 && <li className="text-ink-300 text-sm">No matches found.</li>}
              {results.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => applyResult(r)}
                    className="hover:bg-ink-800 flex w-full cursor-pointer items-center gap-3 rounded-md p-1.5 text-left"
                  >
                    {r.image ? (
                      <img
                        src={r.image}
                        alt=""
                        className="h-10 w-16 rounded object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <span className="bg-ink-800 h-10 w-16 rounded" />
                    )}
                    <span className="min-w-0">
                      <span className="text-ink-100 block truncate text-sm font-bold">
                        {r.name}
                        {r.released && (
                          <span className="text-ink-300 ml-1.5 font-normal">
                            ({r.released.slice(0, 4)})
                          </span>
                        )}
                      </span>
                      <span className="text-ink-300 block truncate text-xs">
                        {r.genres.join(", ") || "—"}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <p className="border-ink-700 bg-ink-950/50 text-ink-300 rounded-md border p-3 text-xs">
          Optional: set <code className="text-brand-300">VITE_RAWG_API_KEY</code> in{" "}
          <code className="text-brand-300">.env</code> (free key from rawg.io/apidocs) to enable
          game lookup with cover art and genres.
        </p>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className={imageUrl ? "" : "sm:col-span-2"}>
          <Label htmlFor="game-title">Title *</Label>
          <Input
            id="game-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Lethal Company"
            required
          />
        </div>

        {imageUrl && (
          <div className="flex items-end gap-2">
            <img src={imageUrl} alt="" className="border-ink-600 h-14 rounded-md border" />
            <Button variant="ghost" size="sm" onClick={() => setImageUrl("")}>
              Remove image
            </Button>
          </div>
        )}

        <div>
          <Label htmlFor="game-platform">Platform</Label>
          <Input
            id="game-platform"
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            placeholder="PC, Switch, PS5…"
            list="platform-options"
          />
          <datalist id="platform-options">
            <option value="PC" />
            <option value="Switch" />
            <option value="PS5" />
            <option value="Xbox" />
            <option value="Mobile" />
          </datalist>
        </div>

        <div>
          <Label htmlFor="game-status">Status</Label>
          <Select
            id="game-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as GameStatus)}
          >
            {GAME_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </Select>
        </div>

        <div className="sm:col-span-2">
          <Label>Genres</Label>
          <div className="flex flex-wrap gap-1.5">
            {GENRES.map((genre) => (
              <button
                key={genre}
                type="button"
                onClick={() => toggleGenre(genre)}
                aria-pressed={genres.includes(genre)}
                className={cn(
                  "cursor-pointer rounded-full border px-2.5 py-0.5 text-xs font-bold transition-colors",
                  genres.includes(genre)
                    ? "border-brand-500 bg-brand-600 text-white"
                    : "border-ink-600 text-ink-300 hover:border-brand-500 hover:text-ink-100",
                )}
              >
                {genre}
              </button>
            ))}
          </div>
        </div>

        <div className="sm:col-span-2">
          <Label>Interested in playing</Label>
          <div className="flex flex-wrap gap-1.5">
            {crew.map((p) => (
              <ProfileChip
                key={p.id}
                profile={p}
                active={interested.includes(p.id)}
                onClick={() => toggleInterest(p.id)}
              />
            ))}
          </div>
        </div>

        <div className="sm:col-span-2">
          <Label htmlFor="game-notes">Notes</Label>
          <Textarea
            id="game-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Why this one? Player count, video idea, price…"
          />
        </div>

        {error && <p className="text-sm text-red-400 sm:col-span-2">{error}</p>}

        <div className="sm:col-span-2">
          <Button type="submit" disabled={saving || !title.trim()}>
            {saving ? "Adding…" : "Add Game"}
          </Button>
        </div>
      </form>
    </div>
  );
}
