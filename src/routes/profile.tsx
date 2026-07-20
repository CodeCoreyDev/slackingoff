import { createFileRoute } from "@tanstack/react-router";
import { LogOut, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { ProfileBadge } from "@/components/profile-badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/field";
import { Panel } from "@/components/ui/panel";
import { signIn, signOut, signUp, useSession } from "@/lib/auth";
import { fetchProfile, ROLE_LABELS, updateProfile, uploadProfileImage } from "@/lib/profiles";
import type { Profile } from "@/lib/profiles";
import { supabaseConfigured } from "@/lib/supabase";

export const Route = createFileRoute("/profile")({
  component: ProfilePage,
});

function ProfilePage() {
  const { session, loading } = useSession();

  if (!supabaseConfigured) {
    return (
      <Panel title="Profiles — Setup Required" className="mx-auto max-w-xl">
        <p className="text-ink-200 text-sm">
          Accounts need a Supabase project. See the README for setup steps.
        </p>
      </Panel>
    );
  }
  if (loading) {
    return <p className="text-ink-300 py-10 text-center text-sm">Checking session…</p>;
  }
  if (!session) return <AuthPanel />;

  return <ProfileEditor userId={session.user.id} />;
}

function AuthPanel() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setNotice(null);
    if (mode === "signin") {
      const message = await signIn(email, password);
      if (message) setError(message);
    } else {
      const result = await signUp(email, password, username.trim());
      if (result.error) {
        setError(result.error);
      } else if (result.needsConfirmation) {
        setNotice("Account created — check your email to confirm it, then sign in.");
        setMode("signin");
      }
    }
    setSubmitting(false);
  }

  const tabClasses = (active: boolean) =>
    active
      ? "border-brand-500 text-white bg-brand-600 rounded-md border px-3 py-1.5 text-sm font-bold"
      : "border-ink-600 text-ink-300 hover:text-ink-100 cursor-pointer rounded-md border px-3 py-1.5 text-sm font-bold";

  return (
    <Panel title={mode === "signin" ? "Sign In" : "Create Account"} className="mx-auto max-w-sm">
      <div className="mb-4 flex gap-2">
        <button
          type="button"
          className={tabClasses(mode === "signin")}
          onClick={() => setMode("signin")}
        >
          Sign In
        </button>
        <button
          type="button"
          className={tabClasses(mode === "signup")}
          onClick={() => setMode("signup")}
        >
          Create Account
        </button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "signup" && (
          <div>
            <Label htmlFor="auth-username">Username</Label>
            <Input
              id="auth-username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. jackson"
              required
            />
          </div>
        )}
        <div>
          <Label htmlFor="auth-email">Email</Label>
          <Input
            id="auth-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </div>
        <div>
          <Label htmlFor="auth-password">Password</Label>
          <Input
            id="auth-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            required
          />
        </div>
        {error && <p className="text-sm text-red-400">{error}</p>}
        {notice && <p className="text-sm text-green-400">{notice}</p>}
        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? "…" : mode === "signin" ? "Sign In" : "Create Account"}
        </Button>
      </form>
    </Panel>
  );
}

function ProfileEditor({ userId }: { userId: string }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [color, setColor] = useState("#7292af");
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<"avatar" | "banner" | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const avatarInput = useRef<HTMLInputElement>(null);
  const bannerInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetchProfile(userId)
      .then((p) => {
        if (cancelled || !p) return;
        setProfile(p);
        setDisplayName(p.display_name);
        setColor(p.color);
        setBio(p.bio);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load profile");
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (!loaded) {
    return <p className="text-ink-300 py-10 text-center text-sm">Loading…</p>;
  }
  if (!profile) {
    return (
      <Panel title="Profile" className="mx-auto max-w-md">
        {error && <p className="mb-3 text-sm text-red-400">{error}</p>}
        <p className="text-ink-200 text-sm">
          No profile found for this account — try signing out and back in.
        </p>
      </Panel>
    );
  }

  const preview: Profile = { ...profile, display_name: displayName || profile.username, color };

  async function handleSave() {
    if (saving) return;
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const updated = await updateProfile(userId, {
        display_name: displayName.trim() || profile!.username,
        color,
        bio: bio.trim(),
      });
      setProfile(updated);
      setMessage("Profile saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setSaving(false);
    }
  }

  async function handleUpload(kind: "avatar" | "banner", file: File | undefined) {
    if (!file || uploading) return;
    setUploading(kind);
    setMessage(null);
    setError(null);
    try {
      const url = await uploadProfileImage(userId, kind, file);
      const updated = await updateProfile(
        userId,
        kind === "avatar" ? { avatar_url: url } : { banner_url: url },
      );
      setProfile(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(null);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Live preview card */}
      <section className="border-ink-700 overflow-hidden rounded-lg border">
        <div
          className="from-brand-800 to-ink-800 h-32 bg-gradient-to-r bg-cover bg-center"
          style={profile.banner_url ? { backgroundImage: `url(${profile.banner_url})` } : undefined}
        />
        <div className="bg-ink-900 px-5 pb-5">
          <div className="-mt-10 flex items-end gap-4">
            <div
              className="bg-ink-800 size-20 shrink-0 overflow-hidden rounded-full border-4 bg-cover bg-center"
              style={{
                borderColor: color,
                ...(profile.avatar_url ? { backgroundImage: `url(${profile.avatar_url})` } : {}),
              }}
            >
              {!profile.avatar_url && (
                <span className="text-ink-300 flex size-full items-center justify-center text-2xl font-black">
                  {(displayName || profile.username).charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-0 pb-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-xl font-black" style={{ color }}>
                  {displayName || profile.username}
                </h1>
                <ProfileBadge profile={preview} />
                <span className="border-ink-600 text-ink-300 rounded-full border px-2 py-0.5 text-xs font-bold">
                  {ROLE_LABELS[profile.role]}
                </span>
              </div>
              <p className="text-ink-300 truncate text-xs">@{profile.username}</p>
            </div>
          </div>
          {bio && <p className="text-ink-200 mt-3 text-sm">{bio}</p>}
        </div>
      </section>

      <Panel
        title="Edit Profile"
        action={
          <Button variant="ghost" size="sm" onClick={() => void signOut()}>
            <LogOut className="size-3.5" />
            Sign out
          </Button>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="profile-name">Display name</Label>
            <Input
              id="profile-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={32}
            />
          </div>

          <div>
            <Label htmlFor="profile-color">Tag color</Label>
            <div className="flex items-center gap-3">
              <input
                id="profile-color"
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="border-ink-600 bg-ink-950 h-9 w-16 cursor-pointer rounded-md border p-1"
              />
              <ProfileBadge profile={preview} />
            </div>
          </div>

          <div>
            <Label>Profile picture</Label>
            <input
              ref={avatarInput}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void handleUpload("avatar", e.target.files?.[0])}
            />
            <Button
              variant="secondary"
              size="sm"
              disabled={uploading !== null}
              onClick={() => avatarInput.current?.click()}
            >
              <Upload className="size-3.5" />
              {uploading === "avatar" ? "Uploading…" : "Upload avatar"}
            </Button>
          </div>

          <div>
            <Label>Banner</Label>
            <input
              ref={bannerInput}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void handleUpload("banner", e.target.files?.[0])}
            />
            <Button
              variant="secondary"
              size="sm"
              disabled={uploading !== null}
              onClick={() => bannerInput.current?.click()}
            >
              <Upload className="size-3.5" />
              {uploading === "banner" ? "Uploading…" : "Upload banner"}
            </Button>
          </div>

          <div className="sm:col-span-2">
            <Label htmlFor="profile-bio">Bio</Label>
            <Textarea
              id="profile-bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={280}
              placeholder="Something about you for the crew page…"
            />
          </div>

          {error && <p className="text-sm text-red-400 sm:col-span-2">{error}</p>}
          {message && <p className="text-sm text-green-400 sm:col-span-2">{message}</p>}

          <div className="sm:col-span-2">
            <Button onClick={() => void handleSave()} disabled={saving}>
              {saving ? "Saving…" : "Save Profile"}
            </Button>
          </div>
        </div>
      </Panel>
    </div>
  );
}
