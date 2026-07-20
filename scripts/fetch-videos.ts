/**
 * Build-time YouTube upload fetcher.
 *
 * Pulls the latest uploads for every channel in `src/data/channels.json` from
 * YouTube's public RSS feeds and writes them to `src/data/videos.json`, which
 * the site imports statically. This means:
 *   - no API key needed (the feeds are public),
 *   - zero API calls per visitor, and
 *   - data refreshes only when we choose to (locally or via the daily CI cron).
 *
 * Note: the RSS feed only exposes a channel's ~15 most recent uploads.
 *
 * Run: pnpm fetch-videos
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(scriptDir, "..", "src", "data");

interface Channel {
  id: string;
  name: string;
  url: string;
}

interface Video {
  id: string;
  channelId: string;
  channelName: string;
  title: string;
  url: string;
  thumbnail: string;
  published: string;
  views: number;
  isShort: boolean;
}

/** Grab the first capture group of `re` in `text`, or "" if no match. */
function match(text: string, re: RegExp): string {
  return re.exec(text)?.[1] ?? "";
}

function decodeEntities(text: string): string {
  return text
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&amp;", "&");
}

function parseFeed(xml: string, channel: Channel): Video[] {
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];
  return entries.map((entry) => {
    const videoId = match(entry, /<yt:videoId>([^<]+)<\/yt:videoId>/);
    const link = match(entry, /<link rel="alternate" href="([^"]+)"/);
    return {
      id: videoId,
      channelId: channel.id,
      channelName: channel.name,
      title: decodeEntities(match(entry, /<media:title>([\s\S]*?)<\/media:title>/)),
      url: link || `https://www.youtube.com/watch?v=${videoId}`,
      thumbnail:
        match(entry, /<media:thumbnail url="([^"]+)"/) ||
        `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      published: match(entry, /<published>([^<]+)<\/published>/),
      views: Number(match(entry, /<media:statistics views="(\d+)"/)) || 0,
      isShort: link.includes("/shorts/"),
    };
  });
}

async function fetchChannel(channel: Channel): Promise<Video[]> {
  const url = `https://www.youtube.com/feeds/videos.xml?channel_id=${channel.id}`;
  const res = await fetch(url, { headers: { Accept: "application/atom+xml" } });
  if (!res.ok) {
    throw new Error(`GET ${url} → ${res.status} ${res.statusText}`);
  }
  const videos = parseFeed(await res.text(), channel);
  console.log(`  ✓ ${channel.name}: ${videos.length} videos`);
  return videos;
}

const channels: Channel[] = JSON.parse(await readFile(join(DATA_DIR, "channels.json"), "utf8"));

if (channels.length === 0) {
  console.error("No channels configured in src/data/channels.json");
  process.exit(1);
}

console.log(`Fetching uploads for ${channels.length} channel(s)…`);
const results = await Promise.allSettled(channels.map(fetchChannel));

const videos = results
  .filter((r): r is PromiseFulfilledResult<Video[]> => r.status === "fulfilled")
  .flatMap((r) => r.value)
  .sort((a, b) => b.published.localeCompare(a.published));

const failures = results.filter((r) => r.status === "rejected");
for (const f of failures) console.error(`  ✗ ${(f as PromiseRejectedResult).reason}`);

if (videos.length === 0) {
  console.error("Every channel fetch failed — keeping the existing videos.json.");
  process.exit(1);
}

await writeFile(
  join(DATA_DIR, "videos.json"),
  `${JSON.stringify({ fetchedAt: new Date().toISOString(), videos }, null, 2)}\n`,
);
console.log(`Wrote src/data/videos.json (${videos.length} videos).`);
