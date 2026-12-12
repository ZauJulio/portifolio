/**
 * Extracts the 11-character YouTube video ID from common YouTube URL formats
 * (`watch?v=`, `youtu.be/`, `embed/`, `shorts/`).
 */
export function extractYouTubeVideoId(url?: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      return id && /^[A-Za-z0-9_-]{6,}$/.test(id) ? id : null;
    }

    if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") {
      const watchId = parsed.searchParams.get("v");
      if (watchId && /^[A-Za-z0-9_-]{6,}$/.test(watchId)) return watchId;

      const segments = parsed.pathname.split("/").filter(Boolean);
      if ((segments[0] === "embed" || segments[0] === "shorts") && segments[1]) {
        return /^[A-Za-z0-9_-]{6,}$/.test(segments[1]) ? segments[1] : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function getYouTubePosterUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}
