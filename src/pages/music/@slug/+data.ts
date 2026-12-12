import enPlaylistsJson from "@content/music/en/playlists.json";
import ptBRPlaylistsJson from "@content/music/pt-BR/playlists.json";
import { render } from "vike/abort";

import { fetchYouTubePlaylistTracks, type PlaylistTrackItem } from "@/server/youtubePlaylist";

import type { Playlist } from "@indago/hyper-json";
import type { PageContextServer } from "vike/types";

type MusicData = { $schema: string; items: Playlist[] };

export type Data = Playlist & { initialTracks: PlaylistTrackItem[] };

export async function data({ canonical: locale, routeParams: { slug } }: PageContextServer) {
  const raw = locale.startsWith("pt") ? ptBRPlaylistsJson : enPlaylistsJson;
  const playlists = (raw as unknown as MusicData).items;
  const playlist = playlists.find((p) => p.id === slug);
  if (!playlist) throw render(404);

  let initialTracks: PlaylistTrackItem[] = [];
  if (playlist.youtubeId) {
    try {
      initialTracks = await fetchYouTubePlaylistTracks(playlist.youtubeId);
    } catch {
      initialTracks = [];
    }
  }

  return { ...playlist, initialTracks };
}
