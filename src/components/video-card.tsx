import { Eye } from "lucide-react";

import { formatDate, formatViews } from "@/lib/utils";
import type { Video } from "@/lib/videos";

export function VideoCard({ video, showChannel }: { video: Video; showChannel?: boolean }) {
  return (
    <a
      href={video.url}
      target="_blank"
      rel="noreferrer"
      className="group border-ink-700 bg-ink-800 hover:border-brand-500 overflow-hidden rounded-lg border transition-colors"
    >
      <div className="bg-ink-950 relative aspect-video overflow-hidden">
        <img
          src={video.thumbnail}
          alt=""
          loading="lazy"
          className="size-full object-cover transition-transform duration-200 group-hover:scale-105"
        />
        {video.isShort && (
          <span className="absolute top-2 right-2 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-bold text-white uppercase">
            Short
          </span>
        )}
      </div>
      <div className="space-y-1 p-3">
        <h3 className="text-ink-100 group-hover:text-brand-300 line-clamp-2 text-sm font-bold">
          {video.title}
        </h3>
        <p className="text-ink-300 flex items-center gap-2 text-xs">
          {showChannel && <span className="text-brand-400">{video.channelName}</span>}
          <span>{formatDate(video.published)}</span>
          {video.views > 0 && (
            <span className="inline-flex items-center gap-1">
              <Eye className="size-3" />
              {formatViews(video.views)}
            </span>
          )}
        </p>
      </div>
    </a>
  );
}
