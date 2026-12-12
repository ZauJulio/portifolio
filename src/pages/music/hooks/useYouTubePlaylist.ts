import { useEffect, useState } from "react";

export interface YouTubeTrack {
  id: string;
  title: string;
  artist: string;
  cover: string;
  url: string;
  duration?: string;
}

interface PlaylistFetchState {
  playlistId: string | null;
  tracks: YouTubeTrack[];
  error: Error | null;
}

export function useYouTubePlaylist(playlistId?: string) {
  const [state, setState] = useState<PlaylistFetchState>({
    playlistId: null,
    tracks: [],
    error: null,
  });

  useEffect(() => {
    if (!playlistId) return;

    const controller = new AbortController();
    let isMounted = true;

    async function fetchPlaylist(listId: string) {
      try {
        const response = await fetch(`/api/youtube/playlist?list=${encodeURIComponent(listId)}`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Playlist request failed (${response.status})`);
        }

        const payload = (await response.json()) as { tracks?: YouTubeTrack[] };
        const items = Array.isArray(payload.tracks) ? payload.tracks : [];

        if (isMounted) {
          setState({ playlistId: listId, tracks: items, error: null });
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        if (isMounted) {
          setState({
            playlistId: listId,
            tracks: [],
            error: err instanceof Error ? err : new Error(String(err)),
          });
        }
      }
    }

    void fetchPlaylist(playlistId);

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [playlistId]);

  if (!playlistId) {
    return { tracks: [] as YouTubeTrack[], loading: false, error: null as Error | null };
  }

  const isCurrent = state.playlistId === playlistId;
  return {
    tracks: isCurrent ? state.tracks : ([] as YouTubeTrack[]),
    loading: !isCurrent,
    error: isCurrent ? state.error : null,
  };
}
