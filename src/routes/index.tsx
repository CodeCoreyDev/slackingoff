import { createFileRoute, Link } from "@tanstack/react-router";

import { CrewCard, useCrew } from "@/components/crew-card";
import { Panel } from "@/components/ui/panel";
import { VideoCard } from "@/components/video-card";
import { CHANNELS, VIDEOS } from "@/lib/videos";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  const crew = useCrew();
  const latest = VIDEOS.filter((v) => !v.isShort).slice(0, 4);
  const fallback = latest.length > 0 ? latest : VIDEOS.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* <section className="border-ink-700 from-brand-800 to-ink-900 rounded-lg border bg-gradient-to-b px-6 py-10 text-center">
        <h1 className="text-4xl font-black tracking-tight text-white italic sm:text-5xl">
          Slacking<span className="text-brand-300">Off</span>
        </h1>
        <p className="text-brand-200 mx-auto mt-3 max-w-xl text-sm">
          Games, chaos, and questionable decisions — new videos on YouTube. This is the crew's home
          base.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {MEMBER_LIST.map((m) => (
            <MemberBadge key={m.id} id={m.id} />
          ))}
        </div>
      </section> */}

      <Panel
        title="Latest Uploads"
        action={
          <Link to="/videos" className="text-brand-200 text-xs font-bold hover:text-white">
            View all →
          </Link>
        }
      >
        {fallback.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {fallback.map((v) => (
              <VideoCard key={v.id} video={v} />
            ))}
          </div>
        ) : (
          <p className="text-ink-300 py-6 text-center text-sm">
            No videos fetched yet. Run <code className="text-brand-300">pnpm fetch-videos</code> to
            pull the latest uploads.
          </p>
        )}
      </Panel>

      {crew && crew.length > 0 && (
        <Panel title="The Crew">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {crew.map((p) => (
              <CrewCard key={p.id} profile={p} />
            ))}
          </div>
        </Panel>
      )}

      <Panel title="The Channel">
        <div className="flex flex-wrap gap-3">
          {CHANNELS.map((c) => (
            <a
              key={c.id}
              href={c.url}
              target="_blank"
              rel="noreferrer"
              className="border-ink-600 bg-ink-800 text-ink-100 hover:border-brand-500 hover:text-brand-300 rounded-md border px-4 py-3 font-bold transition-colors"
            >
              ▶ {c.name}
            </a>
          ))}
        </div>
      </Panel>
    </div>
  );
}
