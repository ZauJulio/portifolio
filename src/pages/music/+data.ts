import enPlaylistsJson from "@content/music/en/playlists.json";
import ptBRPlaylistsJson from "@content/music/pt-BR/playlists.json";

import { fetchYouTubePlaylistTracks, type PlaylistTrackItem } from "@/server/youtubePlaylist";

import type { Playlist } from "@indago/hyper-json";

type MusicData = { $schema: string; items: Playlist[] };

export type Data = Awaited<ReturnType<typeof data>>;

/**
 * Pre-populates playlist tracklists on the server (during SSR and SSG build) so
 * clicking "View tracks" on `/music` works instantaneously and remains available
 * even in static/offline preview environments.
 */
export async function data() {
  const allPlaylists = [
    ...(enPlaylistsJson as unknown as MusicData).items,
    ...(ptBRPlaylistsJson as unknown as MusicData).items,
  ];
  const uniqueIds = Array.from(
    new Set(allPlaylists.map((pl) => pl.youtubeId).filter((id): id is string => Boolean(id))),
  );

  const entries = await Promise.all(
    uniqueIds.map(async (youtubeId) => {
      try {
        const tracks = await fetchYouTubePlaylistTracks(youtubeId);
        return [youtubeId, tracks] as const;
      } catch {
        return [youtubeId, [] as PlaylistTrackItem[]] as const;
      }
    }),
  );

  const playlistTracks: Record<string, PlaylistTrackItem[]> = Object.fromEntries(entries);
  return { playlistTracks };
}
