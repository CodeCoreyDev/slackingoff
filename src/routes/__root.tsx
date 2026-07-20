import { createRootRoute, Link, Outlet } from "@tanstack/react-router";

import { useMyProfile } from "@/lib/auth";
import { canManageGames } from "@/lib/profiles";
import { CHANNELS } from "@/lib/videos";

const navLinkClasses =
  "rounded-md px-3 py-1.5 text-sm font-bold text-ink-200 transition-colors hover:bg-ink-700 hover:text-white [&.active]:bg-brand-600 [&.active]:text-white";

export const Route = createRootRoute({
  component: RootLayout,
});

function RootLayout() {
  const profile = useMyProfile();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-brand-600 bg-ink-900 border-b-2">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" className="group flex items-baseline gap-0.5">
            <span className="text-2xl font-black tracking-tight text-white italic">Slacking</span>
            <span className="text-brand-400 group-hover:text-brand-300 text-2xl font-black tracking-tight italic">
              Off
            </span>
          </Link>
          <nav className="flex items-center gap-1">
            <Link to="/" className={navLinkClasses} activeOptions={{ exact: true }}>
              Home
            </Link>
            <Link to="/videos" className={navLinkClasses}>
              Videos
            </Link>
            {canManageGames(profile) && (
              <Link to="/admin" className={navLinkClasses}>
                Admin
              </Link>
            )}
            <Link to="/profile" className={navLinkClasses}>
              Profile
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <Outlet />
      </main>

      <footer className="border-ink-700 bg-ink-900 border-t">
        <div className="text-ink-300 mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs">
          <span>© {new Date().getFullYear()} SlackingOff</span>
          {CHANNELS[0] && (
            <a
              href={CHANNELS[0].url}
              target="_blank"
              rel="noreferrer"
              className="text-brand-400 hover:text-brand-300 font-bold"
            >
              YouTube ↗
            </a>
          )}
        </div>
      </footer>
    </div>
  );
}
