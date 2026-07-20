import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { Select } from "@/components/ui/field";
import { Panel } from "@/components/ui/panel";
import { VideoCard } from "@/components/video-card";
import { formatDate } from "@/lib/utils";
import { CHANNELS, VIDEOS, VIDEOS_FETCHED_AT } from "@/lib/videos";

export const Route = createFileRoute("/videos")({
  component: VideosPage,
});

function VideosPage() {
  const [channelFilter, setChannelFilter] = useState("all");
  const [includeShorts, setIncludeShorts] = useState(true);

  const visible = useMemo(
    () =>
      VIDEOS.filter((v) => {
        if (channelFilter !== "all" && v.channelId !== channelFilter) return false;
        if (!includeShorts && v.isShort) return false;
        return true;
      }),
    [channelFilter, includeShorts],
  );

  const multiChannel = CHANNELS.length > 1;

  return (
    <Panel
      title="Videos"
      action={
        VIDEOS.length > 0 ? (
          <span className="text-brand-200 text-xs">updated {formatDate(VIDEOS_FETCHED_AT)}</span>
        ) : undefined
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-3">
        {multiChannel && (
          <Select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            className="w-auto"
            aria-label="Filter by channel"
          >
            <option value="all">All channels</option>
            {CHANNELS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        )}
        <label className="text-ink-200 flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={includeShorts}
            onChange={(e) => setIncludeShorts(e.target.checked)}
            className="accent-brand-500"
          />
          Include Shorts
        </label>
      </div>

      {visible.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((v) => (
            <VideoCard key={v.id} video={v} showChannel={multiChannel} />
          ))}
        </div>
      ) : (
        <p className="text-ink-300 py-10 text-center text-sm">
          No videos yet. Run <code className="text-brand-300">pnpm fetch-videos</code> locally, or
          wait for the daily CI refresh.
        </p>
      )}
    </Panel>
  );
}
