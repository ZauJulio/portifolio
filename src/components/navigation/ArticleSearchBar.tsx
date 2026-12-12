import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { FileText, Hash, Loader2, Search, X } from "lucide-react";
import { navigate } from "vike/client/router";

import { useLocale, withLocale } from "@/i18n";
import {
  buildHyperdownSearchUrl,
  parseArticleSearchQuery,
  type ArticleSearchResponse,
  type HyperdownPageHit,
  type HyperdownSectionHit,
} from "@/utils/hyperdownSearch";

interface ArticleSearchBarProps {
  articleSlug?: string;
  onJumpToSection: (headingId: string) => void;
  onNavigateDone?: () => void;
  testId?: string;
}

type SearchResultItem =
  | { kind: "page"; key: string; hit: HyperdownPageHit }
  | { kind: "section"; key: string; hit: HyperdownSectionHit };

/**
 * Editorial HyperDown FTS5 search bar placed directly above "On this page" / "Sumário".
 * Supports global article + section search and `#` prefix to search sections in the current page.
 */
export function ArticleSearchBar({
  articleSlug,
  onJumpToSection,
  onNavigateDone,
  testId = "article-toc-search",
}: ArticleSearchBarProps) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const inputId = useId();

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [settledState, setSettledState] = useState<{
    key: string;
    data: ArticleSearchResponse;
  } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const parsed = parseArticleSearchQuery(query);
  const hasSearchTerm = parsed.term.length > 0;
  const requestKey = `${locale}|${parsed.inPageOnly ? (articleSlug ?? "") : ""}|${parsed.term}`;

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  useEffect(() => {
    if (!hasSearchTerm) return;

    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      try {
        const url = buildHyperdownSearchUrl({
          scope: "articles",
          query: parsed.term,
          locale,
          slug: parsed.inPageOnly ? articleSlug : undefined,
        });
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error(`Search failed: ${response.status}`);
        const payload = (await response.json()) as Partial<ArticleSearchResponse>;
        if (!controller.signal.aborted) {
          setSettledState({
            key: requestKey,
            data: {
              pages: Array.isArray(payload.pages) ? payload.pages : [],
              sections: Array.isArray(payload.sections) ? payload.sections : [],
            },
          });
          setActiveIndex(0);
        }
      } catch {
        if (!controller.signal.aborted) {
          setSettledState({
            key: requestKey,
            data: { pages: [], sections: [] },
          });
        }
      }
    }, 170);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [hasSearchTerm, parsed.term, parsed.inPageOnly, articleSlug, locale, requestKey]);

  const isCurrentSettled = settledState !== null && settledState.key === requestKey;
  const loading = hasSearchTerm && !isCurrentSettled;
  const results: ArticleSearchResponse =
    hasSearchTerm && isCurrentSettled ? settledState.data : { pages: [], sections: [] };

  const flatItems: SearchResultItem[] = [
    ...results.pages.map(
      (hit): SearchResultItem => ({ kind: "page", key: `page:${hit.slug}`, hit }),
    ),
    ...results.sections.map(
      (hit): SearchResultItem => ({
        kind: "section",
        key: `sec:${hit.slug}:${hit.headingId}`,
        hit,
      }),
    ),
  ];

  const activateItem = (item: SearchResultItem) => {
    setOpen(false);
    if (item.kind === "page") {
      onNavigateDone?.();
      void navigate(withLocale(locale, `/articles/${encodeURIComponent(item.hit.slug)}`));
      return;
    }

    if (articleSlug && item.hit.slug === articleSlug) {
      onJumpToSection(item.hit.headingId);
      onNavigateDone?.();
      return;
    }

    onNavigateDone?.();
    void navigate(
      withLocale(
        locale,
        `/articles/${encodeURIComponent(item.hit.slug)}#${encodeURIComponent(item.hit.headingId)}`,
      ),
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (!open || flatItems.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatItems.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = flatItems[activeIndex];
      if (target) activateItem(target);
    }
  };

  const showPopover = open && query.trim().length > 0;

  return (
    <div ref={containerRef} className="relative mb-4">
      <label htmlFor={inputId} className="sr-only">
        {t(($) => $.articles.searchLabel)}
      </label>

      <div className="relative flex items-center">
        {loading ? (
          <Loader2
            aria-hidden="true"
            className="w-3.5 h-3.5 text-stone-400 animate-spin absolute left-3 pointer-events-none"
          />
        ) : parsed.inPageOnly ? (
          <Hash
            aria-hidden="true"
            className="w-3.5 h-3.5 text-[#A30000] dark:text-[#F87171] absolute left-3 pointer-events-none"
          />
        ) : (
          <Search
            aria-hidden="true"
            className="w-3.5 h-3.5 text-stone-400 dark:text-stone-500 absolute left-3 pointer-events-none"
          />
        )}

        <input
          id={inputId}
          type="text"
          data-testid={testId}
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={t(($) => $.articles.searchPlaceholder)}
          autoComplete="off"
          className="w-full pl-8 pr-8 py-2 text-xs rounded-lg border border-stone-300/90 dark:border-stone-800 bg-[#FFFFFF] dark:bg-[#141417] text-[#141414] dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:border-[#A30000] dark:focus:border-[#F87171] transition-colors"
        />

        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSettledState(null);
              setOpen(false);
            }}
            aria-label={t(($) => $.articles.clearSearch)}
            className="absolute right-1.5 p-1 text-stone-400 hover:text-[#141414] dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {showPopover && (
        <div
          data-testid={`${testId}-results`}
          className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-xl border border-stone-200 dark:border-stone-800 bg-[#FFFFFF] dark:bg-[#151518] shadow-xl max-h-80 overflow-y-auto py-1.5"
        >
          {!hasSearchTerm ? (
            <p className="px-3 py-2 text-[11px] font-mono text-stone-500 dark:text-stone-400">
              {t(($) => $.articles.searchInThisPage)}
            </p>
          ) : loading && flatItems.length === 0 ? (
            <p className="px-3 py-2.5 text-xs text-stone-500 dark:text-stone-400">
              {t(($) => $.articles.searchLoading)}
            </p>
          ) : flatItems.length === 0 ? (
            <p className="px-3 py-2.5 text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
              {t(($) => $.articles.searchNoResults)}
            </p>
          ) : (
            <div className="space-y-1">
              {results.pages.length > 0 && (
                <div>
                  <p className="px-3 pt-1 pb-1 text-[10px] font-mono uppercase tracking-[0.12em] text-stone-400 dark:text-stone-500">
                    {t(($) => $.articles.searchArticles)}
                  </p>
                  {results.pages.map((hit) => {
                    const idx = flatItems.findIndex((f) => f.key === `page:${hit.slug}`);
                    const active = idx === activeIndex;
                    return (
                      <button
                        key={`page:${hit.slug}`}
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => activateItem({ kind: "page", key: `page:${hit.slug}`, hit })}
                        className={`w-full text-left px-3 py-1.5 flex items-start gap-2 text-xs transition-colors cursor-pointer ${
                          active
                            ? "bg-stone-100 dark:bg-stone-800/90 text-[#A30000] dark:text-[#F87171]"
                            : "text-stone-700 dark:text-stone-200 hover:bg-stone-100/70 dark:hover:bg-stone-800/60"
                        }`}
                      >
                        <FileText className="w-3.5 h-3.5 mt-0.5 shrink-0 opacity-70" />
                        <span className="line-clamp-2 leading-snug">{hit.title}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {results.sections.length > 0 && (
                <div>
                  <p className="px-3 pt-1.5 pb-1 text-[10px] font-mono uppercase tracking-[0.12em] text-stone-400 dark:text-stone-500">
                    {parsed.inPageOnly
                      ? t(($) => $.articles.searchInThisPage)
                      : t(($) => $.articles.searchSections)}
                  </p>
                  {results.sections.map((hit) => {
                    const itemKey = `sec:${hit.slug}:${hit.headingId}`;
                    const idx = flatItems.findIndex((f) => f.key === itemKey);
                    const active = idx === activeIndex;
                    return (
                      <button
                        key={itemKey}
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => activateItem({ kind: "section", key: itemKey, hit })}
                        className={`w-full text-left px-3 py-1.5 flex items-start gap-2 text-xs transition-colors cursor-pointer ${
                          active
                            ? "bg-stone-100 dark:bg-stone-800/90 text-[#A30000] dark:text-[#F87171]"
                            : "text-stone-700 dark:text-stone-300 hover:bg-stone-100/70 dark:hover:bg-stone-800/60"
                        }`}
                      >
                        <Hash className="w-3.5 h-3.5 mt-0.5 shrink-0 opacity-60" />
                        <span className="min-w-0 flex-1">
                          <span className="block line-clamp-2 leading-snug">{hit.title}</span>
                          {!parsed.inPageOnly && hit.slug !== articleSlug && (
                            <span className="block text-[10px] font-mono text-stone-400 dark:text-stone-500 truncate mt-0.5">
                              {hit.slug}
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
