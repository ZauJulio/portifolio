import { useCallback, useEffect, useState } from "react";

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

export function useYouTubePlaylist(playlistId?: string, initialTracks?: YouTubeTrack[]) {
  const hasInitial = Boolean(initialTracks && initialTracks.length > 0);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [state, setState] = useState<PlaylistFetchState>({
    playlistId: null,
    tracks: [],
    error: null,
  });

  const reload = useCallback(() => {
    setState({ playlistId: null, tracks: [], error: null });
    setReloadNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!playlistId) return;
    // If SSR/SSG already delivered the playlist's tracks and no manual retry was requested, skip redundant fetch
    if (hasInitial && reloadNonce === 0) return;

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
  }, [playlistId, hasInitial, reloadNonce]);

  if (!playlistId) {
    return {
      tracks: [] as YouTubeTrack[],
      loading: false,
      error: null as Error | null,
      reload,
    };
  }

  if (hasInitial && reloadNonce === 0) {
    return {
      tracks: initialTracks ?? ([] as YouTubeTrack[]),
      loading: false,
      error: null as Error | null,
      reload,
    };
  }

  const isCurrent = state.playlistId === playlistId;
  return {
    tracks: isCurrent ? state.tracks : ([] as YouTubeTrack[]),
    loading: !isCurrent,
    error: isCurrent ? state.error : null,
    reload,
  };
}
