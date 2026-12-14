import { useEffect, useSyncExternalStore } from "react";

const STORAGE_KEY = "zau-path-visits-v1";
const VIEWS_API_ENDPOINT = "/api/views";
const REMOTE_REFRESH_INTERVAL_MS = 30_000;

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
  source: "umami" | "local";
}

const listeners = new Set<() => void>();
let storeVersion = 1;
let remoteCounts: Record<string, number> = {};
let localCounts: Record<string, number> = {};
let hydrated = false;
let remoteFetchPromise: Promise<void> | null = null;
let lastRemoteFetchedAt = 0;
const sessionRecorded = new Set<string>();

/**
 * Normalizes a tracking path to a clean canonical key without locale prefixes
 * (e.g. "/pt/articles/building-zerowhats/" -> "/articles/building-zerowhats").
 */
export function normalizeAnalyticsPath(rawPath: string): string {
  const trimmed = (rawPath || "/").trim();
  const withoutOrigin = trimmed.replace(/^https?:\/\/[^/]+/i, "");
  const [withoutHash] = withoutOrigin.split("#");
  const [pathname] = withoutHash.split("?");
  const cleaned = pathname.replace(/\/{2,}/g, "/").replace(/\/+$/, "");
  const withSlash = cleaned.startsWith("/") ? cleaned || "/" : `/${cleaned}`;

  if (withSlash === "/pt") return "/";
  if (withSlash.startsWith("/pt/")) {
    return withSlash.slice(3) || "/";
  }
  return withSlash;
}

/**
 * Merges remote counts from the server API (Umami / local store) with client local counts.
 */
export function mergeProviderCounts(
  remotePaths: Record<string, number> | null,
  localPaths: Record<string, number>,
): Record<string, number> {
  const merged: Record<string, number> = {};

  for (const map of [remotePaths, localPaths]) {
    if (!map) continue;
    for (const [key, rawVal] of Object.entries(map)) {
      const norm = normalizeAnalyticsPath(key);
      const val = Math.max(0, Math.floor(Number(rawVal) || 0));
      merged[norm] = Math.max(merged[norm] ?? 0, val);
    }
  }

  return merged;
}

function loadLocalCounts(): Record<string, number> {
  if (typeof window === "undefined") return {};
  if (hydrated) return localCounts;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, number>;
      if (parsed && typeof parsed === "object") {
        localCounts = mergeProviderCounts(null, parsed);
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
  storeVersion += 1;
  for (const fn of listeners) {
    fn();
  }
}

function subscribeToStore(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getClientStoreVersion(): number {
  return storeVersion;
}

function getServerStoreVersion(): number {
  return 0;
}

/**
 * Fetches aggregate per-path visit counters from `/api/views` (backed by Umami Cloud
 * and the server store).
 */
export function hydrateRemotePathCounts(force = false): Promise<void> {
  if (typeof window === "undefined" || typeof fetch === "undefined") {
    return Promise.resolve();
  }

  const now = Date.now();
  if (!force && remoteFetchPromise) return remoteFetchPromise;
  if (!force && lastRemoteFetchedAt > 0 && now - lastRemoteFetchedAt < REMOTE_REFRESH_INTERVAL_MS) {
    return Promise.resolve();
  }

  remoteFetchPromise = (async () => {
    let serverCounts: Record<string, number> | null = null;

    try {
      const res = await fetch(VIEWS_API_ENDPOINT, {
        method: "GET",
        headers: { Accept: "application/json" },
      });
      if (res.ok) {
        const data = (await res.json()) as { counts?: Record<string, number> };
        if (data?.counts && typeof data.counts === "object") {
          serverCounts = data.counts;
        }
      }
    } catch {
      // Non-fatal if API is temporarily unreachable
    }

    lastRemoteFetchedAt = Date.now();
    remoteFetchPromise = null;

    const combinedRemote = mergeProviderCounts(serverCounts, remoteCounts);

    if (Object.keys(combinedRemote).length > 0) {
      remoteCounts = combinedRemote;
      const store = loadLocalCounts();
      let updatedLocal = false;
      for (const [k, v] of Object.entries(remoteCounts)) {
        if (v > (store[k] ?? 0)) {
          store[k] = v;
          updatedLocal = true;
        }
      }
      if (updatedLocal) saveLocalCounts();
      emitChange();
    }
  })();

  return remoteFetchPromise;
}

function sendVisitToServer(canonicalPath: string): void {
  if (typeof window === "undefined" || typeof fetch === "undefined") return;

  void fetch(VIEWS_API_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ path: canonicalPath }),
    keepalive: true,
  })
    .then(async (res) => {
      if (!res.ok) return;
      const data = (await res.json()) as { path?: string; count?: number };
      const returnedCount = Math.floor(Number(data?.count) || 0);
      if (returnedCount <= 0) return;

      const key = normalizeAnalyticsPath(data?.path || canonicalPath);
      const prevRemote = remoteCounts[key] ?? 0;
      const store = loadLocalCounts();
      const prevLocal = store[key] ?? 0;
      const next = Math.max(prevRemote, prevLocal, returnedCount);

      if (next !== prevRemote || next !== prevLocal) {
        remoteCounts[key] = next;
        store[key] = next;
        saveLocalCounts();
        emitChange();
      }
    })
    .catch(() => {
      // Local optimistic increment still remains persisted in localStorage
    });
}

/**
 * Dispatches a path visit to `/api/views` and increments
 * the persistent per-path visit counter once per session per path.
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
    sendVisitToServer(path);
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
 * SSR-safe (renders 0 on server and hydrates cleanly via useSyncExternalStore)
 * and synced with `/api/views`.
 */
export function usePathCount(
  rawPath: string,
  trackOnMount = false,
  category?: AnalyticsCategory,
): number {
  const path = normalizeAnalyticsPath(rawPath);
  const version = useSyncExternalStore(
    subscribeToStore,
    getClientStoreVersion,
    getServerStoreVersion,
  );

  useEffect(() => {
    void hydrateRemotePathCounts();
    if (trackOnMount) {
      trackPathVisit(path, { category });
    }
  }, [path, trackOnMount, category]);

  return version > 0 ? getPathVisitCount(path) : 0;
}

/**
 * Reactive reader hook for listing pages (Articles, Reviews, Music, etc.) so every
 * card count updates immediately once localStorage and `/api/views` finish hydrating.
 */
export function useVisitCounts(): (rawPath: string) => number {
  const version = useSyncExternalStore(
    subscribeToStore,
    getClientStoreVersion,
    getServerStoreVersion,
  );

  useEffect(() => {
    void hydrateRemotePathCounts();
  }, []);

  return (rawPath: string) => (version > 0 ? getPathVisitCount(rawPath) : 0);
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
