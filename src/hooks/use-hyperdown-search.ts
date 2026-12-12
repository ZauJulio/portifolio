import { useEffect, useState } from "react";

import type { Locale } from "@/i18n";
import { buildHyperdownSearchUrl, type HyperdownSearchScope } from "@/utils/hyperdownSearch";

interface UseHyperdownSearchOptions<T> {
  scope: HyperdownSearchScope;
  query: string;
  locale: Locale;
  initialItems: T[];
  type?: string;
  debounceMs?: number;
}

interface UseHyperdownSearchResult<T> {
  items: T[];
  loading: boolean;
  isSearchActive: boolean;
}

/**
 * Debounced client hook backed by HyperDown's SQLite FTS5 `/api/search` endpoint.
 * When `query` is empty, returns `initialItems` immediately with zero network latency.
 * Synchronizes `?q=` in the URL so searches remain shareable and SSR-compatible.
 */
export function useHyperdownSearch<T>({
  scope,
  query,
  locale,
  initialItems,
  type,
  debounceMs = 180,
}: UseHyperdownSearchOptions<T>): UseHyperdownSearchResult<T> {
  const trimmed = query.trim();
  const [state, setState] = useState<{
    key: string;
    items: T[] | null;
  } | null>(null);

  const requestKey = `${scope}|${locale}|${type ?? ""}|${trimmed}`;

  // Keep `?q=` synced in the address bar without full page reloads
  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    const currentQ = url.searchParams.get("q") ?? "";
    if (trimmed === currentQ) return;
    if (trimmed) {
      url.searchParams.set("q", trimmed);
    } else {
      url.searchParams.delete("q");
    }
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, [trimmed]);

  useEffect(() => {
    if (!trimmed) return;

    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      try {
        const url = buildHyperdownSearchUrl({
          scope,
          query: trimmed,
          locale,
          type,
        });
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error(`Search request failed: ${response.status}`);
        const payload = (await response.json()) as { items?: T[] };
        if (!controller.signal.aborted) {
          setState({ key: requestKey, items: Array.isArray(payload.items) ? payload.items : [] });
        }
      } catch {
        if (!controller.signal.aborted) {
          setState({ key: requestKey, items: null });
        }
      }
    }, debounceMs);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [scope, trimmed, locale, type, debounceMs, requestKey]);

  if (!trimmed) {
    return {
      items: initialItems,
      loading: false,
      isSearchActive: false,
    };
  }

  const settled = state !== null && state.key === requestKey;

  return {
    items: settled && state.items !== null ? state.items : initialItems,
    loading: !settled,
    isSearchActive: true,
  };
}
