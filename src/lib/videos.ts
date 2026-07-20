import channelsJson from "@/data/channels.json";
import videosJson from "@/data/videos.json";

export interface Channel {
  id: string;
  name: string;
  url: string;
}

export interface Video {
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

export const CHANNELS: Channel[] = channelsJson;

interface VideosFile {
  fetchedAt: string;
  videos: Video[];
}

const data = videosJson as VideosFile;

/** All videos, newest first (the fetch script writes them pre-sorted). */
export const VIDEOS: Video[] = data.videos;

export const VIDEOS_FETCHED_AT: string = data.fetchedAt;
