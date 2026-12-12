import { useEffect, useState } from "react";

const STORAGE_KEY = "zau-path-visits-v1";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

export type AnalyticsCategory =
  | "page"
  | "article"
  | "recipe"
  | "review"
  | "photo"
  | "music_track"
  | "music_playlist";

export interface PathCountSnapshot {
  counts: Record<string, number>;
  source: "google" | "local";
}

const listeners = new Set<() => void>();
let remoteCounts: Record<string, number> = {};
let localCounts: Record<string, number> = {};
let hydrated = false;
let remoteFetchPromise: Promise<void> | null = null;
const sessionRecorded = new Set<string>();

/**
 * Normalizes a tracking path to a clean lowercase canonical key (e.g. "/articles/building-zerowhats").
 */
export function normalizeAnalyticsPath(rawPath: string): string {
  const trimmed = (rawPath || "/").trim();
  const withoutOrigin = trimmed.replace(/^https?:\/\/[^/]+/i, "");
  const [pathname] = withoutOrigin.split("#");
  const cleaned = pathname.replace(/\/{2,}/g, "/").replace(/\/+$/, "");
  return cleaned.startsWith("/") ? cleaned || "/" : `/${cleaned}`;
}

/**
 * Merges remote counts from Google Analytics/Sites API with local counts.
 */
export function mergeProviderCounts(
  googlePaths: Record<string, number> | null,
  localPaths: Record<string, number>,
): Record<string, number> {
  const merged: Record<string, number> = {};
  const keys = new Set<string>([
    ...Object.keys(googlePaths || {}),
    ...Object.keys(localPaths || {}),
  ]);

  for (const key of keys) {
    const norm = normalizeAnalyticsPath(key);
    const g = Math.max(0, Number(googlePaths?.[key] ?? googlePaths?.[norm] ?? 0) || 0);
    const l = Math.max(0, Number(localPaths?.[key] ?? localPaths?.[norm] ?? 0) || 0);
    merged[norm] = Math.max(g, l);
  }

  return merged;
}

function loadLocalCounts(): Record<string, number> {
  if (hydrated) return localCounts;
  hydrated = true;
  if (typeof window === "undefined") return localCounts;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, number>;
      if (parsed && typeof parsed === "object") {
        localCounts = parsed;
      }
    }
  } catch {
    // ignore storage restrictions
  }
  return localCounts;
}

function saveLocalCounts() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(localCounts));
  } catch {
    // ignore storage restrictions
  }
}

function emitChange() {
  for (const fn of listeners) {
    fn();
  }
}

const DEFAULT_UMAMI_SRC = "https://cloud.umami.is/script.js";
const DEFAULT_UMAMI_WEBSITE_ID = "70a4d918-b144-4d4f-96b3-abfa2248242e";

/**
 * Dynamically initializes Google Site Tag (gtag.js) when VITE_GA_MEASUREMENT_ID is set,
 * and loads the zaujulio.com Umami analytics script in production builds.
 * Silently skips if blocked by browser privacy tools.
 */
export function initGoogleTag(): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const measurementId = import.meta.env?.VITE_GA_MEASUREMENT_ID as string | undefined;
  if (measurementId && !document.getElementById("zau-gtag-script")) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
    window.gtag("js", new Date());
    window.gtag("config", measurementId, { send_page_view: false });

    const script = document.createElement("script");
    script.id = "zau-gtag-script";
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    script.onerror = () => {
      // Ignore if Google scripts are blocked
    };
    document.head.appendChild(script);
  }

  // Real Umami website ID pulled from zauJulio/portifolio (production only, non-fatal)
  if (import.meta.env?.PROD) {
    const umamiId =
      (import.meta.env?.VITE_UMAMI_WEBSITE_ID as string | undefined) || DEFAULT_UMAMI_WEBSITE_ID;
    const umamiSrc = (import.meta.env?.VITE_UMAMI_URL as string | undefined) || DEFAULT_UMAMI_SRC;
    if (umamiId && !document.querySelector(`script[data-website-id="${umamiId}"]`)) {
      const umami = document.createElement("script");
      umami.defer = true;
      umami.src = umamiSrc;
      umami.dataset.websiteId = umamiId;
      umami.addEventListener("error", () => umami.remove());
      document.head.appendChild(umami);
    }
  }
}

/**
 * Fetches aggregate per-path visit counters from the configured Google Sites / Analytics endpoint.
 */
export function hydrateRemotePathCounts(): Promise<void> {
  if (remoteFetchPromise) return remoteFetchPromise;
  if (typeof window === "undefined" || typeof fetch === "undefined") {
    return Promise.resolve();
  }

  const googleEndpoint = import.meta.env?.VITE_GOOGLE_SITES_COUNTER_API as string | undefined;
  if (!googleEndpoint) {
    return Promise.resolve();
  }

  remoteFetchPromise = (async () => {
    let googlePaths: Record<string, number> | null = null;

    try {
      const res = await fetch(googleEndpoint, { method: "GET", mode: "cors" });
      const data = res.ok ? await res.json() : null;
      if (data && typeof data === "object") {
        googlePaths = (data.paths || data) as Record<string, number>;
      }
    } catch {
      // Ignore if Google endpoint is blocked or unreachable
    }

    if (googlePaths) {
      remoteCounts = mergeProviderCounts(googlePaths, {});
      emitChange();
    }
  })();

  return remoteFetchPromise;
}

/**
 * Dispatches a path visit to Google Analytics (gtag) and increments the persistent
 * per-path visit counter once per session per path.
 */
export function trackPathVisit(
  rawPath: string,
  options?: { category?: AnalyticsCategory; title?: string; forceIncrement?: boolean },
): number {
  const path = normalizeAnalyticsPath(rawPath);
  const store = loadLocalCounts();

  const shouldIncrement = options?.forceIncrement || !sessionRecorded.has(path);
  if (shouldIncrement) {
    sessionRecorded.add(path);
    const current = Math.max(store[path] || 0, remoteCounts[path] || 0);
    store[path] = current + 1;
    saveLocalCounts();
    emitChange();
  }

  if (typeof window !== "undefined") {
    try {
      if (typeof window.gtag === "function") {
        window.gtag("event", "page_view", {
          page_path: path,
          page_title: options?.title || document.title,
        });
        if (options?.category && options.category !== "page") {
          window.gtag("event", options.category, {
            page_path: path,
            item_label: options.title || path,
          });
        }
      }
    } catch {
      // Ignore if Google scripts are blocked
    }
  }

  return getPathVisitCount(path);
}

export function getPathVisitCount(rawPath: string): number {
  const path = normalizeAnalyticsPath(rawPath);
  const store = loadLocalCounts();
  return Math.max(store[path] || 0, remoteCounts[path] || 0);
}

/**
 * React hook returning the live visit count for a specific path,
 * syncing Google Analytics / Sites data with local interactions.
 */
export function usePathCount(
  rawPath: string,
  trackOnMount = false,
  category?: AnalyticsCategory,
): number {
  const path = normalizeAnalyticsPath(rawPath);
  const [count, setCount] = useState<number>(() => getPathVisitCount(path));

  useEffect(() => {
    void hydrateRemotePathCounts();

    const sync = () => setCount(getPathVisitCount(path));
    listeners.add(sync);

    if (trackOnMount) {
      trackPathVisit(path, { category });
    } else {
      sync();
    }

    return () => {
      listeners.delete(sync);
    };
  }, [path, trackOnMount, category]);

  return count;
}

export function formatVisitCount(count: number, locale: "pt" | "en"): string {
  const safe = Math.max(0, count);
  return new Intl.NumberFormat(locale === "pt" ? "pt-BR" : "en-US").format(safe);
}

/**
 * Normalizes verbose reading-time strings (e.g. "24 min read", "24 min de leitura")
 * into compact editorial form ("24 min").
 */
export function formatCompactReadingTime(readingTime: string): string {
  const match = readingTime.match(/\d+\s*min/i);
  if (match) {
    return match[0].replace(/\s+/g, " ").toLowerCase();
  }
  return readingTime.trim();
}
