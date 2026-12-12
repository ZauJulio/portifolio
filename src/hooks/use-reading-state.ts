import { useCallback, useSyncExternalStore } from "react";

// Tracks which articles/recipes the visitor has already opened, in localStorage,
// so listing cards can be dimmed ("already read"). Read state is per-browser and
// has no SSR equivalent, so the server snapshot stays empty and client hydration
// subscribes via useSyncExternalStore without triggering cascading renders.

const STORAGE_KEY = "portifolio:reading";

export type ReadableType = "article" | "recipe" | "review";

const keyOf = (type: ReadableType, slug: string) => `${type}:${slug}`;

const EMPTY_SET = new Set<string>();
const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedSet: Set<string> = EMPTY_SET;

function getClientSnapshot(): Set<string> {
  if (typeof window === "undefined") return EMPTY_SET;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedSet;
    cachedRaw = raw;
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    cachedSet = new Set(
      Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : [],
    );
    return cachedSet;
  } catch {
    return EMPTY_SET;
  }
}

function getServerSnapshot(): Set<string> {
  return EMPTY_SET;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window === "undefined") {
    return () => listeners.delete(listener);
  }
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function persist(set: Set<string>): void {
  try {
    const serialized = JSON.stringify([...set]);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedSet = set;
  } catch {
    // Quota / disabled storage — read state is best-effort, never fatal.
  }
  for (const listener of listeners) {
    listener();
  }
}

/**
 * Read-tracking for content listings/detail pages.
 *
 * - `isRead(type, slug)` — whether the item has been opened (always `false` on SSR).
 * - `markRead(type, slug)` — record an item as read (call on a detail page mount).
 */
export function useReadingState() {
  const readSet = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);

  const markRead = useCallback((type: ReadableType, slug: string) => {
    const current = getClientSnapshot();
    const key = keyOf(type, slug);
    if (current.has(key)) return;

    const next = new Set(current).add(key);
    persist(next);
  }, []);

  const isRead = useCallback(
    (type: ReadableType, slug: string) => readSet.has(keyOf(type, slug)),
    [readSet],
  );

  return { isRead, markRead, readSet };
}
