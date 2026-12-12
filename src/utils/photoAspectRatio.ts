const STORAGE_KEY = "zaujulio:photo-aspect-ratios:v1";
const AR_FILENAME_RE = /--ar-(\d+(?:\.\d+)?)(?=\.[^./?#]+(?:[?#].*)?$)/i;
const MIN_RATIO = 0.35;
const MAX_RATIO = 3.0;

let memoryCache: Record<string, number> | null = null;

function clampRatio(ratio: number): number | null {
  if (!Number.isFinite(ratio) || ratio <= 0) return null;
  const clamped = Math.min(MAX_RATIO, Math.max(MIN_RATIO, ratio));
  return Number(clamped.toFixed(4));
}

function readStorageCache(): Record<string, number> {
  if (memoryCache) return memoryCache;
  if (typeof window === "undefined") {
    memoryCache = {};
    return memoryCache;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      memoryCache = {};
      return memoryCache;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const clean: Record<string, number> = {};
      for (const [key, value] of Object.entries(parsed)) {
        if (typeof value === "number") {
          const valid = clampRatio(value);
          if (valid !== null) clean[key] = valid;
        }
      }
      memoryCache = clean;
      return memoryCache;
    }
  } catch {
    // Ignore storage read errors
  }
  memoryCache = {};
  return memoryCache;
}

function writeStorageCache(cache: Record<string, number>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Extracts an aspect ratio encoded in the filename (e.g. `photo--ar-1.5.jpg` -> `1.5`).
 */
export function parseAspectRatioFromSrc(src: string): number | null {
  const match = src.match(AR_FILENAME_RE);
  if (!match) return null;
  return clampRatio(Number(match[1]));
}

/**
 * Resolves a photo's aspect ratio:
 * 1. Filename-encoded ratio (`--ar-<ratio>`) — instant & deterministic during SSR/CSR.
 * 2. Dynamically measured ratio persisted in `localStorage`.
 * 3. Fallback ratio (default 4:3).
 */
export function resolvePhotoAspectRatio(src: string, fallback = 4 / 3): number {
  const fromFilename = parseAspectRatioFromSrc(src);
  if (fromFilename !== null) return fromFilename;

  const cached = readStorageCache()[src];
  if (typeof cached === "number") return cached;

  return fallback;
}

/**
 * Records a photo's dynamically loaded natural dimensions into `localStorage`
 * and returns the computed aspect ratio.
 */
export function recordPhotoAspectRatio(
  src: string,
  naturalWidth: number,
  naturalHeight: number,
): number | null {
  if (!naturalWidth || !naturalHeight) return null;
  const ratio = clampRatio(naturalWidth / naturalHeight);
  if (ratio === null) return null;

  const cache = readStorageCache();
  if (cache[src] !== ratio) {
    cache[src] = ratio;
    writeStorageCache(cache);
  }
  return ratio;
}
