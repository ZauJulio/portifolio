import { useEffect, useState } from "react";

import type { Locale } from "@/i18n";
import {
  buildHyperdownSearchUrl,
  type HyperdownSearchScope,
  type HyperdownSectionHit,
} from "@/utils/hyperdownSearch";

interface UseHyperdownSearchOptions<T> {
  scope: HyperdownSearchScope;
  query: string;
  locale: Locale;
  initialItems: T[];
  initialSearchQuery?: string;
  initialSearchResults?: T[];
  initialSections?: HyperdownSectionHit[];
  type?: string;
  debounceMs?: number;
  syncUrl?: boolean;
}

interface UseHyperdownSearchResult<T> {
  items: T[];
  sections: HyperdownSectionHit[];
  loading: boolean;
  isSearchActive: boolean;
}

const EMPTY_SECTIONS: HyperdownSectionHit[] = [];

/**
 * Debounced client hook backed by HyperDown's SQLite FTS5 `/api/search` endpoint.
 * - When `query` is empty, returns `initialItems` (the full collection) with zero latency.
 * - When `query` matches the SSR `initialSearchQuery`, returns `initialSearchResults`
 *   immediately without flashing or losing the unfiltered catalog on clear.
 */
export function useHyperdownSearch<T>({
  scope,
  query,
  locale,
  initialItems,
  initialSearchQuery = "",
  initialSearchResults,
  initialSections = EMPTY_SECTIONS,
  type,
  debounceMs = 180,
  syncUrl = true,
}: UseHyperdownSearchOptions<T>): UseHyperdownSearchResult<T> {
  const trimmed = query.trim();
  const trimmedInitial = initialSearchQuery.trim();
  const matchesInitialSsr =
    Boolean(trimmed) &&
    trimmed === trimmedInitial &&
    Array.isArray(initialSearchResults) &&
    (!type || type === "all");

  const [state, setState] = useState<{
    key: string;
    items: T[] | null;
    sections: HyperdownSectionHit[];
  } | null>(null);

  const requestKey = `${scope}|${locale}|${type ?? ""}|${trimmed}`;

  // Optionally keep `?q=` synced in the address bar without full page reloads
  useEffect(() => {
    if (!syncUrl || typeof window === "undefined") return;
    const url = new URL(window.location.href);
    const currentQ = url.searchParams.get("q") ?? "";
    if (trimmed === currentQ) return;
    if (trimmed) {
      url.searchParams.set("q", trimmed);
    } else {
      url.searchParams.delete("q");
    }
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, [trimmed, syncUrl]);

  useEffect(() => {
    if (!trimmed || matchesInitialSsr) return;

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
        const payload = (await response.json()) as {
          items?: T[];
          sections?: HyperdownSectionHit[];
        };
        if (!controller.signal.aborted) {
          setState({
            key: requestKey,
            items: Array.isArray(payload.items) ? payload.items : [],
            sections: Array.isArray(payload.sections) ? payload.sections : EMPTY_SECTIONS,
          });
        }
      } catch {
        if (!controller.signal.aborted) {
          setState({ key: requestKey, items: null, sections: EMPTY_SECTIONS });
        }
      }
    }, debounceMs);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [scope, trimmed, locale, type, debounceMs, requestKey, matchesInitialSsr]);

  if (!trimmed) {
    return {
      items: initialItems,
      sections: EMPTY_SECTIONS,
      loading: false,
      isSearchActive: false,
    };
  }

  if (matchesInitialSsr) {
    return {
      items: initialSearchResults,
      sections: initialSections,
      loading: false,
      isSearchActive: true,
    };
  }

  const settled = state !== null && state.key === requestKey;

  return {
    items: settled && state.items !== null ? state.items : initialItems,
    sections: settled ? state.sections : EMPTY_SECTIONS,
    loading: !settled,
    isSearchActive: true,
  };
}
