import { getColorSync } from "colorthief";

const STORAGE_KEY = "zaujulio:book-dominant-colors:v1";

export interface DerivedSpinePalette {
  bg: string;
  border: string;
  textColor: string;
  mutedText: string;
  ruleColor: string;
  ribShadow: string;
  cornerTint: string;
  isLight: boolean;
}

let memoryCache: Record<string, string> | null = null;
const inFlightRequests = new Map<string, Promise<string | null>>();

function readStorageCache(): Record<string, string> {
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
      const clean: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v)) {
          clean[k] = v.toUpperCase();
        }
      }
      memoryCache = clean;
      return memoryCache;
    }
  } catch {
    // Ignore storage access errors
  }
  memoryCache = {};
  return memoryCache;
}

function writeStorageCache(cache: Record<string, string>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage quota errors
  }
}

export function getCachedDominantColor(src?: string): string | null {
  if (!src) return null;
  return readStorageCache()[src] ?? null;
}

/**
 * Dynamically extracts the dominant color of an image via `colorthief`
 * and persists the resulting hex value in `localStorage`.
 */
export function extractDominantColor(src: string): Promise<string | null> {
  if (!src || typeof window === "undefined" || typeof document === "undefined") {
    return Promise.resolve(null);
  }

  const cached = getCachedDominantColor(src);
  if (cached) return Promise.resolve(cached);

  const existing = inFlightRequests.get(src);
  if (existing) return existing;

  const request = new Promise<string | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";

    img.onload = () => {
      try {
        const dominant = getColorSync(img);
        if (!dominant) {
          resolve(null);
          return;
        }
        const hex = dominant.hex().toUpperCase();
        const cache = readStorageCache();
        cache[src] = hex;
        writeStorageCache(cache);
        resolve(hex);
      } catch {
        resolve(null);
      }
    };

    img.onerror = () => resolve(null);
    img.src = src;
  }).finally(() => {
    inFlightRequests.delete(src);
  });

  inFlightRequests.set(src, request);
  return request;
}

function clampByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(Number.isFinite(value) ? value : 0)));
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => clampByte(n).toString(16).padStart(2, "0").toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace(/^#/, "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const parsed = Number.parseInt(full, 16);
  if (Number.isNaN(parsed)) return { r: 35, g: 35, b: 40 };
  return {
    r: (parsed >> 16) & 255,
    g: (parsed >> 8) & 255,
    b: parsed & 255,
  };
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const linearize = (channel: number) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

export function deriveSpinePaletteFromColor(dominantHex: string): DerivedSpinePalette {
  const light = getRelativeLuminance(dominantHex) > 0.42;
  const { r, g, b } = hexToRgb(dominantHex);
  const delta = light ? -38 : 34;
  const border = rgbToHex(r + delta, g + delta, b + delta);

  return {
    bg: dominantHex,
    border,
    textColor: light ? "#161513" : "#F5F3EE",
    mutedText: light ? "rgba(22, 21, 19, 0.68)" : "rgba(245, 243, 238, 0.72)",
    ruleColor: light ? "rgba(163, 0, 0, 0.76)" : "rgba(245, 243, 238, 0.46)",
    ribShadow: light ? "rgba(20, 18, 16, 0.16)" : "rgba(0, 0, 0, 0.42)",
    cornerTint: light ? "rgba(22, 21, 19, 0.34)" : "rgba(255, 255, 255, 0.34)",
    isLight: light,
  };
}
