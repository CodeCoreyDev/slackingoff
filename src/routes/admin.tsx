import { createFileRoute, Link } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { GameForm } from "@/components/game-form";
import { GameTable } from "@/components/game-table";
import { ProfileBadge } from "@/components/profile-badge";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { signOut, useSession } from "@/lib/auth";
import { addGame, deleteGame, fetchGames, updateGame } from "@/lib/games";
import type { Game, GameStatus, NewGame } from "@/lib/games";
import { canManageGames, fetchCrew, fetchProfile } from "@/lib/profiles";
import type { Profile } from "@/lib/profiles";
import { supabaseConfigured } from "@/lib/supabase";

export const Route = createFileRoute("/admin")({
  component: AdminPage,
});

function AdminPage() {
  const { session, loading } = useSession();

  if (!supabaseConfigured) return <SetupNotice />;
  if (loading) {
    return <p className="text-ink-300 py-10 text-center text-sm">Checking session…</p>;
  }
  if (!session) return <SignInPrompt />;

  return <GamePicker userId={session.user.id} />;
}

function SetupNotice() {
  return (
    <Panel title="Admin — Setup Required" className="mx-auto max-w-xl">
      <div className="text-ink-200 space-y-3 text-sm">
        <p>
          The admin area needs a Supabase project. Copy <code>.env.example</code> to{" "}
          <code>.env</code> and fill in <code>VITE_SUPABASE_URL</code> and{" "}
          <code>VITE_SUPABASE_ANON_KEY</code>, then restart the dev server.
        </p>
        <p>
          Full setup steps (create the project, run <code>supabase/schema.sql</code>, add accounts)
          are in the README.
        </p>
      </div>
    </Panel>
  );
}

function SignInPrompt() {
  return (
    <Panel title="Members Only" className="mx-auto max-w-sm">
      <p className="text-ink-200 text-sm">
        The game picker is for the crew. Sign in on your{" "}
        <Link to="/profile" className="text-brand-300 hover:text-brand-200 font-bold">
          profile page
        </Link>{" "}
        first.
      </p>
    </Panel>
  );
}

function NoAccess({ profile }: { profile: Profile | null }) {
  return (
    <Panel title="Crew Only" className="mx-auto max-w-md">
      <div className="text-ink-200 space-y-3 text-sm">
        <p>
          {profile ? (
            <>
              You're signed in as <ProfileBadge profile={profile} />, but the game picker is only
              for crew and admin accounts.
            </>
          ) : (
            "Your account doesn't have a profile yet — try signing out and back in."
          )}
        </p>
        <p>Ask Corey to promote your account if you should have access.</p>
        <Button variant="secondary" size="sm" onClick={() => void signOut()}>
          <LogOut className="size-3.5" />
          Sign out
        </Button>
      </div>
    </Panel>
  );
}

function GamePicker({ userId }: { userId: string }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [crew, setCrew] = useState<Profile[]>([]);
  const [games, setGames] = useState<Game[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  const reloadGames = useCallback(async () => {
    try {
      setGames(await fetchGames());
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load games");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const me = await fetchProfile(userId);
        if (cancelled) return;
        setProfile(me);
        if (canManageGames(me)) {
          const [crewList] = await Promise.all([fetchCrew(), reloadGames()]);
          if (cancelled) return;
          setCrew(crewList);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : "Failed to load profile");
        }
      } finally {
        if (!cancelled) setLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, reloadGames]);

  if (!loaded) {
    return <p className="text-ink-300 py-10 text-center text-sm">Loading…</p>;
  }
  if (!canManageGames(profile)) return <NoAccess profile={profile} />;

  async function handleAdd(game: NewGame) {
    const created = await addGame(game);
    setGames((prev) => [created, ...prev]);
  }

  async function handleStatusChange(id: string, status: GameStatus) {
    setGames((prev) => prev.map((g) => (g.id === id ? { ...g, status } : g)));
    try {
      await updateGame(id, { status });
    } catch {
      void reloadGames();
    }
  }

  async function handleToggleInterest(id: string, profileId: string) {
    const game = games.find((g) => g.id === id);
    if (!game) return;
    const interested = game.interested.includes(profileId)
      ? game.interested.filter((m) => m !== profileId)
      : [...game.interested, profileId];
    setGames((prev) => prev.map((g) => (g.id === id ? { ...g, interested } : g)));
    try {
      await updateGame(id, { interested });
    } catch {
      void reloadGames();
    }
  }

  async function handleDelete(id: string) {
    setGames((prev) => prev.filter((g) => g.id !== id));
    try {
      await deleteGame(id);
    } catch {
      void reloadGames();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-black text-white">Game Picker</h1>
        <div className="text-ink-300 flex items-center gap-3 text-sm">
          {profile && (
            <Link to="/profile" className="hover:text-ink-100 flex items-center gap-1.5">
              Signed in as <ProfileBadge profile={profile} />
            </Link>
          )}
          <Button variant="secondary" size="sm" onClick={() => void signOut()}>
            <LogOut className="size-3.5" />
            Sign out
          </Button>
        </div>
      </div>

      <Panel title="Add a Game">
        <GameForm crew={crew} onSubmit={handleAdd} />
      </Panel>

      <Panel title="The List">
        {loadError && <p className="mb-3 text-sm text-red-400">{loadError}</p>}
        <GameTable
          games={games}
          crew={crew}
          onToggleInterest={(id, profileId) => void handleToggleInterest(id, profileId)}
          onStatusChange={(id, status) => void handleStatusChange(id, status)}
          onDelete={(id) => void handleDelete(id)}
        />
      </Panel>
    </div>
  );
}
