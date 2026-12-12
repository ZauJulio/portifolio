export interface PlaylistTrackItem {
  id: string;
  title: string;
  artist: string;
  cover: string;
  url: string;
  duration?: string;
}

const PLAYLIST_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
const DURATION_RE = /^\d{1,2}:\d{2}(?::\d{2})?$/;
const CACHE_TTL_MS = 15 * 60 * 1000;

const playlistCache = new Map<string, { expiresAt: number; tracks: PlaylistTrackItem[] }>();

export function isValidPlaylistId(playlistId: string): boolean {
  return PLAYLIST_ID_RE.test(playlistId);
}

function cleanArtistName(raw?: string): string {
  if (!raw) return "YouTube Music";
  return raw.replace(/\s*-\s*Topic$/i, "").trim() || "YouTube Music";
}

function isUnavailableTitle(title: string): boolean {
  return (
    !title ||
    title === "[Private video]" ||
    title === "[Deleted video]" ||
    title === "Private video" ||
    title === "Deleted video"
  );
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

function readTextRun(field: unknown): string {
  if (!field || typeof field !== "object") return "";
  const record = field as {
    simpleText?: unknown;
    content?: unknown;
    runs?: Array<{ text?: unknown }>;
  };
  if (typeof record.simpleText === "string") return record.simpleText.trim();
  if (typeof record.content === "string") return record.content.trim();
  if (Array.isArray(record.runs)) {
    return record.runs
      .map((r) => (typeof r?.text === "string" ? r.text : ""))
      .join("")
      .trim();
  }
  return "";
}

function extractBalancedJsonObject(source: string, startIndex: number): string | null {
  let depth = 0;
  let inString = false;
  let escaped = false;
  let began = false;

  for (let i = startIndex; i < source.length; i++) {
    const ch = source[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
      continue;
    }
    if (ch === "{") {
      depth++;
      began = true;
    } else if (ch === "}") {
      depth--;
      if (began && depth === 0) {
        return source.slice(startIndex, i + 1);
      }
    }
  }
  return null;
}

function collectPlaylistVideoRenderers(node: unknown, out: Array<Record<string, unknown>>): void {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const item of node) collectPlaylistVideoRenderers(item, out);
    return;
  }

  const record = node as Record<string, unknown>;
  if (record.playlistVideoRenderer && typeof record.playlistVideoRenderer === "object") {
    out.push(record.playlistVideoRenderer as Record<string, unknown>);
    return;
  }

  for (const val of Object.values(record)) {
    if (val && typeof val === "object") {
      collectPlaylistVideoRenderers(val, out);
    }
  }
}

function collectLockupViewModels(node: unknown, out: Array<Record<string, unknown>>): void {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const item of node) collectLockupViewModels(item, out);
    return;
  }

  const record = node as Record<string, unknown>;
  if (record.lockupViewModel && typeof record.lockupViewModel === "object") {
    out.push(record.lockupViewModel as Record<string, unknown>);
    return;
  }

  for (const val of Object.values(record)) {
    if (val && typeof val === "object") {
      collectLockupViewModels(val, out);
    }
  }
}

function extractDurationFromLockup(lockup: Record<string, unknown>): string | undefined {
  const overlays = (
    lockup.contentImage as
      | {
          thumbnailViewModel?: {
            overlays?: Array<{
              thumbnailBottomOverlayViewModel?: {
                badges?: Array<{
                  thumbnailBadgeViewModel?: { text?: unknown };
                }>;
              };
            }>;
          };
        }
      | undefined
  )?.thumbnailViewModel?.overlays;

  if (!Array.isArray(overlays)) return undefined;

  for (const overlay of overlays) {
    const badges = overlay?.thumbnailBottomOverlayViewModel?.badges;
    if (!Array.isArray(badges)) continue;
    for (const badge of badges) {
      const text = badge?.thumbnailBadgeViewModel?.text;
      if (typeof text === "string" && DURATION_RE.test(text.trim())) {
        return text.trim();
      }
    }
  }
  return undefined;
}

function extractCoverFromLockup(lockup: Record<string, unknown>, videoId: string): string {
  const sources = (
    lockup.contentImage as
      | {
          thumbnailViewModel?: {
            image?: { sources?: Array<{ url?: unknown; width?: number }> };
          };
        }
      | undefined
  )?.thumbnailViewModel?.image?.sources;

  if (Array.isArray(sources) && sources.length > 0) {
    const best = sources[sources.length - 1];
    if (typeof best?.url === "string" && best.url.length > 0) {
      return best.url;
    }
  }
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

function extractArtistFromLockup(lockup: Record<string, unknown>): string {
  const rows = (
    lockup.metadata as
      | {
          lockupMetadataViewModel?: {
            metadata?: {
              contentMetadataViewModel?: {
                metadataRows?: Array<{
                  metadataParts?: Array<{ text?: { content?: unknown } }>;
                }>;
              };
            };
          };
        }
      | undefined
  )?.lockupMetadataViewModel?.metadata?.contentMetadataViewModel?.metadataRows;

  if (Array.isArray(rows)) {
    const firstPart = rows[0]?.metadataParts?.[0]?.text?.content;
    if (typeof firstPart === "string" && firstPart.trim()) {
      return cleanArtistName(firstPart);
    }
  }

  return "YouTube Music";
}

/**
 * Pure parser: extracts playlist tracks from a parsed YouTube InnerTube or `ytInitialData`
 * JSON payload. Supports both YouTube's modern `lockupViewModel` schema and legacy
 * `playlistVideoRenderer` nodes.
 */
export function extractTracksFromBrowseData(
  parsed: unknown,
  playlistId: string,
): PlaylistTrackItem[] {
  const seen = new Set<string>();
  const tracks: PlaylistTrackItem[] = [];

  // 1. Modern YouTube `lockupViewModel` entries (2025/2026+ playlist responses)
  const lockups: Array<Record<string, unknown>> = [];
  collectLockupViewModels(parsed, lockups);

  for (const lockup of lockups) {
    const videoId = typeof lockup.contentId === "string" ? lockup.contentId.trim() : "";
    if (!videoId || seen.has(videoId)) continue;

    const meta = (
      lockup.metadata as { lockupMetadataViewModel?: Record<string, unknown> } | undefined
    )?.lockupMetadataViewModel;
    const title = readTextRun(meta?.title);
    if (isUnavailableTitle(title)) continue;

    const artist = extractArtistFromLockup(lockup);
    const duration = extractDurationFromLockup(lockup);
    const cover = extractCoverFromLockup(lockup, videoId);

    seen.add(videoId);
    tracks.push({
      id: videoId,
      title,
      artist,
      cover,
      duration,
      url: `https://music.youtube.com/watch?v=${videoId}&list=${playlistId}`,
    });
  }

  if (tracks.length > 0) return tracks;

  // 2. Legacy YouTube `playlistVideoRenderer` entries
  const renderers: Array<Record<string, unknown>> = [];
  collectPlaylistVideoRenderers(parsed, renderers);

  for (const item of renderers) {
    const videoId = typeof item.videoId === "string" ? item.videoId.trim() : "";
    if (!videoId || seen.has(videoId)) continue;

    const title = readTextRun(item.title);
    if (isUnavailableTitle(title)) continue;

    const artist = cleanArtistName(readTextRun(item.shortBylineText));
    const duration = readTextRun(item.lengthText) || undefined;
    const thumbs = (item.thumbnail as { thumbnails?: Array<{ url?: string }> } | undefined)
      ?.thumbnails;
    const bestThumb = thumbs && thumbs.length > 0 ? thumbs[thumbs.length - 1]?.url : undefined;
    const cover = bestThumb || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

    seen.add(videoId);
    tracks.push({
      id: videoId,
      title,
      artist,
      cover,
      duration,
      url: `https://music.youtube.com/watch?v=${videoId}&list=${playlistId}`,
    });
  }

  return tracks;
}

/**
 * Pure parser: extracts playlist tracks from a YouTube playlist HTML page containing `ytInitialData`.
 */
export function extractTracksFromInitialData(
  html: string,
  playlistId: string,
): PlaylistTrackItem[] {
  const markers = ["var ytInitialData = ", 'window["ytInitialData"] = ', "ytInitialData = "];

  let jsonText: string | null = null;
  for (const marker of markers) {
    const idx = html.indexOf(marker);
    if (idx !== -1) {
      const braceStart = html.indexOf("{", idx + marker.length);
      if (braceStart !== -1) {
        jsonText = extractBalancedJsonObject(html, braceStart);
        if (jsonText) break;
      }
    }
  }

  if (!jsonText) return [];

  try {
    const parsed: unknown = JSON.parse(jsonText);
    return extractTracksFromBrowseData(parsed, playlistId);
  } catch {
    return [];
  }
}

/**
 * Pure parser: extracts playlist tracks from YouTube's public Atom XML feed.
 */
export function extractTracksFromAtomFeed(xml: string, playlistId: string): PlaylistTrackItem[] {
  const entryRe = /<entry>([\s\S]*?)<\/entry>/g;
  const tracks: PlaylistTrackItem[] = [];
  const seen = new Set<string>();

  let match = entryRe.exec(xml);
  while (match) {
    const block = match[1];
    const idMatch = /<yt:videoId>([^<]+)<\/yt:videoId>/.exec(block);
    const titleMatch = /<title>([^<]+)<\/title>/.exec(block);
    const authorMatch = /<author>[\s\S]*?<name>([^<]+)<\/name>[\s\S]*?<\/author>/.exec(block);
    const thumbMatch = /<media:thumbnail[^>]+url="([^"]+)"/.exec(block);

    const videoId = idMatch?.[1]?.trim() ?? "";
    const title = decodeXmlEntities(titleMatch?.[1]?.trim() ?? "");

    if (videoId && !isUnavailableTitle(title) && !seen.has(videoId)) {
      seen.add(videoId);
      tracks.push({
        id: videoId,
        title,
        artist: cleanArtistName(decodeXmlEntities(authorMatch?.[1]?.trim() ?? "")),
        cover: thumbMatch?.[1] || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        url: `https://music.youtube.com/watch?v=${videoId}&list=${playlistId}`,
      });
    }

    match = entryRe.exec(xml);
  }

  return tracks;
}

async function fetchViaOfficialApi(
  playlistId: string,
  apiKey: string,
): Promise<PlaylistTrackItem[]> {
  interface ApiItem {
    snippet?: {
      title?: string;
      videoOwnerChannelTitle?: string;
      resourceId?: { videoId?: string };
      thumbnails?: {
        maxres?: { url?: string };
        high?: { url?: string };
        medium?: { url?: string };
        default?: { url?: string };
      };
    };
  }

  const tracks: PlaylistTrackItem[] = [];
  let pageToken: string | undefined;

  do {
    const url = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=50&playlistId=${encodeURIComponent(playlistId)}&key=${encodeURIComponent(apiKey)}${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ""}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) break;
    const data = (await res.json()) as { items?: ApiItem[]; nextPageToken?: string };
    if (!Array.isArray(data.items)) break;

    for (const item of data.items) {
      const snippet = item.snippet;
      const videoId = snippet?.resourceId?.videoId;
      const title = snippet?.title;
      if (!videoId || !title || isUnavailableTitle(title)) continue;
      const thumbs = snippet?.thumbnails;
      tracks.push({
        id: videoId,
        title,
        artist: cleanArtistName(snippet?.videoOwnerChannelTitle),
        cover:
          thumbs?.high?.url ||
          thumbs?.medium?.url ||
          thumbs?.maxres?.url ||
          thumbs?.default?.url ||
          `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        url: `https://music.youtube.com/watch?v=${videoId}&list=${playlistId}`,
      });
    }
    pageToken = data.nextPageToken;
  } while (pageToken && tracks.length < 200);

  return tracks;
}

async function fetchViaInnerTube(playlistId: string): Promise<PlaylistTrackItem[]> {
  const res = await fetch("https://www.youtube.com/youtubei/v1/browse?prettyPrint=false", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept-Language": "en-US,en;q=0.9",
      "User-Agent":
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    },
    body: JSON.stringify({
      context: {
        client: {
          clientName: "WEB",
          clientVersion: "2.20250101.00.00",
          hl: "en",
          gl: "US",
        },
      },
      browseId: `VL${playlistId}`,
    }),
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) return [];
  const data: unknown = await res.json();
  return extractTracksFromBrowseData(data, playlistId);
}

export async function fetchYouTubePlaylistTracks(playlistId: string): Promise<PlaylistTrackItem[]> {
  if (!isValidPlaylistId(playlistId)) return [];

  const cached = playlistCache.get(playlistId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.tracks;
  }

  let tracks: PlaylistTrackItem[] = [];

  // 1. Official YouTube Data API v3 if key is configured server-side
  const apiKey = process.env.YOUTUBE_API_KEY || process.env.VITE_YOUTUBE_API_KEY;
  if (apiKey) {
    try {
      tracks = await fetchViaOfficialApi(playlistId, apiKey);
    } catch {
      // Fall through to keyless extractors
    }
  }

  // 2. YouTube InnerTube public browse API — returns up to 100 tracks with durations and clean artist names
  if (tracks.length === 0) {
    try {
      tracks = await fetchViaInnerTube(playlistId);
    } catch {
      // Fall through to HTML initial data extractor
    }
  }

  // 3. Public YouTube playlist page (`ytInitialData`) fallback
  if (tracks.length === 0) {
    try {
      const res = await fetch(
        `https://www.youtube.com/playlist?list=${encodeURIComponent(playlistId)}&hl=en`,
        {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
            "Accept-Language": "en-US,en;q=0.9",
            Cookie: "CONSENT=YES+cb.20210328-17-p0.en+FX+667",
          },
          signal: AbortSignal.timeout(8000),
        },
      );
      if (res.ok) {
        const html = await res.text();
        tracks = extractTracksFromInitialData(html, playlistId);
      }
    } catch {
      // Fall through to Atom feed
    }
  }

  // 4. Public YouTube Atom XML feed fallback (up to 15 recent items)
  if (tracks.length === 0) {
    try {
      const res = await fetch(
        `https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(playlistId)}`,
        {
          headers: {
            "User-Agent": "Mozilla/5.0 (compatible; PortfolioReader/1.0)",
          },
          signal: AbortSignal.timeout(7000),
        },
      );
      if (res.ok) {
        const xml = await res.text();
        tracks = extractTracksFromAtomFeed(xml, playlistId);
      }
    } catch {
      // Network unavailable
    }
  }

  if (tracks.length > 0) {
    playlistCache.set(playlistId, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      tracks,
    });
  }

  return tracks;
}
