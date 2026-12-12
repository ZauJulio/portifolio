import rawPlaylistTracks from './playlistTracksData.json';

export interface MusicPlaylistTrack {
  id: string;
  title: string;
  artist: string;
  youtubeId: string;
  cover: string;
}

interface RawPlaylistTrackEntry {
  youtubeId: string;
  title: string;
  artist: string;
}

const ytThumb = (youtubeId: string) =>
  `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;

function buildTracks(
  playlistId: string,
  entries: RawPlaylistTrackEntry[]
): MusicPlaylistTrack[] {
  return entries.map((entry, idx) => ({
    id: `pl-${playlistId}-${idx + 1}`,
    title: entry.title,
    artist: entry.artist,
    youtubeId: entry.youtubeId,
    cover: ytThumb(entry.youtubeId),
  }));
}

const rawMap = rawPlaylistTracks as Record<string, RawPlaylistTrackEntry[]>;

/**
 * Full authentic tracklists fetched directly from all 4 YouTube Music playlists:
 * 1: NJP (26 tracks)
 * 2: Tô Com Fome (105 tracks)
 * 3: Mi Fuente Eres Tu (66 tracks)
 * 4: Nameless World (26 tracks)
 */
export const PLAYLIST_TRACKS: Record<string, MusicPlaylistTrack[]> = {
  '1': buildTracks('1', rawMap['1'] || []),
  '2': buildTracks('2', rawMap['2'] || []),
  '3': buildTracks('3', rawMap['3'] || []),
  '4': buildTracks('4', rawMap['4'] || []),
};
