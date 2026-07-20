import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";

import { ProfileChip } from "@/components/profile-badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { GAME_STATUSES, GENRES, STATUS_LABELS, STATUS_STYLES } from "@/lib/games";
import type { Game, GameStatus } from "@/lib/games";
import type { Profile } from "@/lib/profiles";
import { cn, formatDate } from "@/lib/utils";

type SortKey = "title" | "platform" | "status" | "created_at";

const COLUMNS: { key: SortKey | null; label: string }[] = [
  { key: "title", label: "Game" },
  { key: "platform", label: "Platform" },
  { key: null, label: "Genres" },
  { key: null, label: "Interested" },
  { key: "status", label: "Status" },
  { key: "created_at", label: "Added" },
];

export function GameTable({
  games,
  crew,
  onToggleInterest,
  onStatusChange,
  onDelete,
}: {
  games: Game[];
  crew: Profile[];
  onToggleInterest: (id: string, profileId: string) => void;
  onStatusChange: (id: string, status: GameStatus) => void;
  onDelete: (id: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [onlyMode, setOnlyMode] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [genreFilter, setGenreFilter] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("created_at");
  const [sortAsc, setSortAsc] = useState(false);

  function toggleMemberFilter(profileId: string) {
    setSelectedMembers((prev) =>
      prev.includes(profileId) ? prev.filter((m) => m !== profileId) : [...prev, profileId],
    );
  }

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = games.filter((g) => {
      if (
        q &&
        !`${g.title} ${g.platform} ${g.genres.join(" ")} ${g.notes}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (selectedMembers.length > 0) {
        if (onlyMode) {
          // Exactly these members and nobody else.
          if (
            g.interested.length !== selectedMembers.length ||
            !selectedMembers.every((m) => g.interested.includes(m))
          ) {
            return false;
          }
        } else if (!selectedMembers.every((m) => g.interested.includes(m))) {
          return false;
        }
      }
      if (statusFilter !== "all" && g.status !== statusFilter) return false;
      if (genreFilter !== "all" && !g.genres.includes(genreFilter)) return false;
      return true;
    });
    const dir = sortAsc ? 1 : -1;
    return filtered.toSorted((a, b) => {
      const av = String(a[sortKey]).toLowerCase();
      const bv = String(b[sortKey]).toLowerCase();
      return av < bv ? -dir : av > bv ? dir : 0;
    });
  }, [games, search, selectedMembers, onlyMode, statusFilter, genreFilter, sortKey, sortAsc]);

  function toggleSort(key: SortKey) {
    if (key === sortKey) {
      setSortAsc((v) => !v);
    } else {
      setSortKey(key);
      setSortAsc(key !== "created_at");
    }
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search games…"
          aria-label="Search games"
        />
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
        >
          <option value="all">All statuses</option>
          {GAME_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </Select>
        <Select
          value={genreFilter}
          onChange={(e) => setGenreFilter(e.target.value)}
          aria-label="Filter by genre"
        >
          <option value="all">All genres</option>
          {GENRES.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </Select>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-ink-300 text-xs font-bold tracking-wide uppercase">Interested:</span>
        {crew.map((p) => (
          <ProfileChip
            key={p.id}
            profile={p}
            active={selectedMembers.includes(p.id)}
            onClick={() => toggleMemberFilter(p.id)}
            title={`Filter by ${p.display_name}`}
          />
        ))}
        {selectedMembers.length > 0 && (
          <>
            <label className="text-ink-200 flex cursor-pointer items-center gap-1.5 text-xs">
              <input
                type="checkbox"
                checked={onlyMode}
                onChange={(e) => setOnlyMode(e.target.checked)}
                className="accent-brand-500"
              />
              Only these members
            </label>
            <Button variant="ghost" size="sm" onClick={() => setSelectedMembers([])}>
              Clear
            </Button>
          </>
        )}
      </div>

      <div className="border-ink-700 overflow-x-auto rounded-md border">
        <table className="w-full min-w-190 border-collapse text-sm">
          <thead>
            <tr className="border-ink-700 bg-ink-800 border-b text-left">
              {COLUMNS.map((col) =>
                col.key ? (
                  <th key={col.label} className="p-0">
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key!)}
                      className="text-ink-300 hover:text-brand-300 flex w-full cursor-pointer items-center gap-1 px-3 py-2 text-xs font-bold tracking-wide uppercase"
                    >
                      {col.label}
                      {sortKey === col.key &&
                        (sortAsc ? (
                          <ArrowUp className="size-3" />
                        ) : (
                          <ArrowDown className="size-3" />
                        ))}
                    </button>
                  </th>
                ) : (
                  <th
                    key={col.label}
                    className="text-ink-300 px-3 py-2 text-xs font-bold tracking-wide uppercase"
                  >
                    {col.label}
                  </th>
                ),
              )}
              <th />
            </tr>
          </thead>
          <tbody>
            {visible.map((game) => (
              <tr
                key={game.id}
                className="border-ink-800 hover:bg-ink-800/50 border-b last:border-b-0"
              >
                <td className="px-3 py-2">
                  <div className="flex items-center gap-3">
                    {game.image_url && (
                      <img
                        src={game.image_url}
                        alt=""
                        loading="lazy"
                        className="h-10 w-16 shrink-0 rounded object-cover"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="text-ink-100 font-bold">{game.title}</div>
                      {game.notes && (
                        <div className="text-ink-300 mt-0.5 text-xs">{game.notes}</div>
                      )}
                    </div>
                  </div>
                </td>
                <td className="text-ink-200 px-3 py-2">{game.platform || "—"}</td>
                <td className="px-3 py-2">
                  {game.genres.length > 0 ? (
                    <div className="flex max-w-44 flex-wrap gap-1">
                      {game.genres.map((g) => (
                        <span
                          key={g}
                          className="bg-brand-800 text-brand-200 rounded-full px-2 py-0.5 text-[11px] font-bold"
                        >
                          {g}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-ink-300">—</span>
                  )}
                </td>
                <td className="px-3 py-2">
                  <div className="flex flex-wrap gap-1">
                    {crew.map((p) => (
                      <ProfileChip
                        key={p.id}
                        profile={p}
                        active={game.interested.includes(p.id)}
                        onClick={() => onToggleInterest(game.id, p.id)}
                        title={`Toggle ${p.display_name} for ${game.title}`}
                      />
                    ))}
                  </div>
                </td>
                <td className="px-3 py-2">
                  <select
                    value={game.status}
                    onChange={(e) => onStatusChange(game.id, e.target.value as GameStatus)}
                    className={cn(
                      "cursor-pointer rounded-full border-none px-2 py-1 text-xs font-bold",
                      STATUS_STYLES[game.status],
                    )}
                    aria-label={`Status for ${game.title}`}
                  >
                    {GAME_STATUSES.map((s) => (
                      <option key={s} value={s} className="bg-ink-900 text-ink-100">
                        {STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="text-ink-300 px-3 py-2 text-xs whitespace-nowrap">
                  {formatDate(game.created_at)}
                </td>
                <td className="px-3 py-2 text-right">
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      if (confirm(`Delete "${game.title}"?`)) onDelete(game.id);
                    }}
                    aria-label={`Delete ${game.title}`}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={7} className="text-ink-300 px-3 py-8 text-center">
                  {games.length === 0
                    ? "No games yet — add the first one above."
                    : "Nothing matches those filters."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="text-ink-300 text-xs">
        {visible.length} of {games.length} games
      </p>
    </div>
  );
}
