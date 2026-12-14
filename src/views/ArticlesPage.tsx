import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { MdxRender, type ArticleMeta, type ReviewMeta } from "@indago/hyper-down";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Hash,
  LayoutGrid,
  List,
  Loader2,
  Search,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import type { RouteId, ThemeMode } from "@/components/design/Header";
import { SmartImage } from "@/components/design/SmartImage";
import { ZauLogo } from "@/components/icons/Logo";
import { AnimatedHeroFallback } from "@/components/ilustrations/AnimatedHeroFallback";
import { mdxComponents } from "@/components/mdx/mdx-components";
import { ZoomableImage } from "@/components/mdx/ZoomableImage";
import { useHyperdownSearch } from "@/hooks/use-hyperdown-search";
import type { Locale } from "@/i18n";
import type { ArticlesViewMode } from "@/pages/articles/+data";
import { getArticleContent } from "@/pages/articles/data";
import {
  EDITORIAL_DESK_IDS,
  filterArticles,
  resolveArticleDesks,
  type EditorialDeskId,
} from "@/utils/articleFilter";
import { formatDateShort } from "@/utils/dateFormat";
import {
  formatCompactReadingTime,
  formatVisitCount,
  getPathVisitCount,
  usePathCount,
} from "@/utils/editorialAnalytics";
import type { HyperdownSectionHit } from "@/utils/hyperdownSearch";
import { getThumbnailSrc } from "@/utils/thumbnailUrl";

const HERO_ROTATION_MS = 7000;
const HERO_MAX_ARTICLES = 3;

interface ArticlesPageProps {
  locale: Locale;
  theme: ThemeMode;
  articles: ArticleMeta[];
  initialFilteredArticles?: ArticleMeta[];
  initialMatchedSections?: HyperdownSectionHit[];
  reviews?: ReviewMeta[];
  initialSearchQuery?: string;
  initialViewMode?: ArticlesViewMode;
  activeSlug?: string;
  onSelectArticle: (slug?: string, headingId?: string) => void;
  onNavigate: (route: RouteId, slug?: string) => void;
}

function resolveArticleCover(rawCover?: string | null): string | null {
  if (!rawCover) return null;
  if (rawCover === "https://zaujulio.com/glitch-bg-1920.avif") {
    return "/glitch-bg-1920.avif";
  }
  return rawCover;
}

export function ArticlesPage({
  locale,
  theme,
  articles,
  initialFilteredArticles,
  initialMatchedSections = [],
  reviews = [],
  initialSearchQuery = "",
  initialViewMode = "frontpage",
  activeSlug,
  onSelectArticle,
  onNavigate,
}: ArticlesPageProps) {
  const { t } = useTranslation();
  const canonical = locale === "pt" ? "pt-BR" : "en";

  const [query, setQuery] = useState(initialSearchQuery);
  const [viewMode, setViewMode] = useState<ArticlesViewMode>(initialViewMode);
  const [selectedDesk, setSelectedDesk] = useState<EditorialDeskId | null>(null);
  const [readProgress, setReadProgress] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const heroContainerRef = useRef<HTMLElement>(null);

  const trimmedQuery = query.trim();

  // Keep `?q=` and `?view=all` synced in the address bar without full page reloads
  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    const nextUrl = new URL(window.location.href);

    if (viewMode === "list") {
      if (trimmedQuery) {
        nextUrl.searchParams.set("q", trimmedQuery);
        nextUrl.searchParams.delete("view");
      } else {
        nextUrl.searchParams.delete("q");
        nextUrl.searchParams.set("view", "all");
      }
    } else {
      nextUrl.searchParams.delete("q");
      nextUrl.searchParams.delete("view");
    }

    if (nextUrl.search !== url.search) {
      window.history.replaceState(null, "", `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`);
    }
  }, [viewMode, trimmedQuery]);

  // Close frontpage search popover on outside click
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  // HyperDown FTS5 search powering both the live dropdown and the full List View
  const {
    items: hyperdownArticles,
    sections: hyperdownSections,
    loading: searchingArticles,
  } = useHyperdownSearch<ArticleMeta>({
    scope: "articles",
    query,
    locale,
    initialItems: articles,
    initialSearchQuery,
    initialSearchResults: initialFilteredArticles,
    initialSections: initialMatchedSections,
    syncUrl: false,
  });

  const selectedArticle: ArticleMeta | undefined = activeSlug
    ? articles.find((a) => a.slug === activeSlug)
    : undefined;

  const selectedArticleReads = usePathCount(
    selectedArticle ? `/articles/${selectedArticle.slug}` : "/articles",
    Boolean(selectedArticle),
    "article",
  );

  useEffect(() => {
    if (!selectedArticle) return;
    const onScroll = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - doc.clientHeight;
      if (total <= 0) {
        setReadProgress(0);
        return;
      }
      setReadProgress(Math.min(100, Math.max(0, (window.scrollY / total) * 100)));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [selectedArticle]);

  // Frontpage pool: filtered only by editorial desk (search shows in live dropdown until "Ver todos")
  const frontpageArticles = useMemo(
    () => filterArticles(articles, "", selectedDesk),
    [articles, selectedDesk],
  );

  // List view pool: preserves HyperDown relevance order when searching, applies desk filter if selected
  const listArticles = useMemo(() => {
    const base = trimmedQuery ? hyperdownArticles : articles;
    if (!selectedDesk) {
      return trimmedQuery
        ? base
        : [...base].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    }
    const deskLower = selectedDesk.toLowerCase();
    return base.filter((article) => {
      const desks = resolveArticleDesks(article);
      return desks.some((d) => d.toLowerCase() === deskLower);
    });
  }, [articles, hyperdownArticles, trimmedQuery, selectedDesk]);

  // Group matched HyperDown sections by article slug for inline jump links in List View
  const sectionsBySlug = useMemo(() => {
    const map = new Map<string, HyperdownSectionHit[]>();
    for (const sec of hyperdownSections) {
      const list = map.get(sec.slug) ?? [];
      if (list.length < 3 && !list.some((existing) => existing.headingId === sec.headingId)) {
        list.push(sec);
      }
      map.set(sec.slug, list);
    }
    return map;
  }, [hyperdownSections]);

  // Pause hero auto-rotation on hover or keyboard focus without attaching JSX mouse handlers to <article>
  useEffect(() => {
    const el = heroContainerRef.current;
    if (!el || selectedArticle || viewMode !== "frontpage") return;
    const pause = () => setHeroPaused(true);
    const resume = () => setHeroPaused(false);
    el.addEventListener("mouseenter", pause);
    el.addEventListener("mouseleave", resume);
    el.addEventListener("focusin", pause);
    el.addEventListener("focusout", resume);
    return () => {
      el.removeEventListener("mouseenter", pause);
      el.removeEventListener("mouseleave", resume);
      el.removeEventListener("focusin", pause);
      el.removeEventListener("focusout", resume);
    };
  }, [selectedArticle, viewMode]);

  // Auto-rotate the featured Hero Article across the 3 latest articles every HERO_ROTATION_MS
  const heroArticles = useMemo(
    () => frontpageArticles.slice(0, HERO_MAX_ARTICLES),
    [frontpageArticles],
  );
  const heroCount = heroArticles.length;
  useEffect(() => {
    if (selectedArticle || viewMode !== "frontpage" || heroPaused || heroCount <= 1) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroCount);
    }, HERO_ROTATION_MS);

    return () => window.clearInterval(timer);
  }, [selectedArticle, viewMode, heroPaused, heroCount]);

  const activeHeroIndex = heroCount > 0 ? heroIndex % heroCount : 0;
  const leadArticle = heroArticles[activeHeroIndex];
  const leadDesks = leadArticle ? resolveArticleDesks(leadArticle) : [];
  const leadCover = leadArticle ? resolveArticleCover(leadArticle.cover) : null;
  // Keep every article visible in the listing below without shifting as the hero rotates
  const secondaryArticles = frontpageArticles;

  const openListView = (withQuery?: string) => {
    if (typeof withQuery === "string") {
      setQuery(withQuery);
    }
    setDropdownOpen(false);
    setViewMode("list");
  };

  const returnToFrontPage = () => {
    setQuery("");
    setSelectedDesk(null);
    setDropdownOpen(false);
    setViewMode("frontpage");
  };

  const deskLabel = (id: EditorialDeskId) => {
    switch (id) {
      case "arquitetura":
        return t(($) => $.articles.desks.arquitetura);
      case "bastidores":
        return t(($) => $.articles.desks.bastidores);
      case "ciencia":
        return t(($) => $.articles.desks.ciencia);
      case "produto":
        return t(($) => $.articles.desks.produto);
      case "guias":
        return t(($) => $.articles.desks.guias);
    }
  };

  // Full Editorial Article Reader View (reuses HyperDown MdxRender)
  if (selectedArticle) {
    const selectedDesks = resolveArticleDesks(selectedArticle);
    const selectedCover = resolveArticleCover(selectedArticle.cover);
    const currentIndex = articles.findIndex((a) => a.slug === selectedArticle.slug);
    const nextArticle = articles[(currentIndex + 1) % articles.length];

    return (
      <div className="bg-[#FFFFFF] dark:bg-[#0D0D0E] text-[#141414] dark:text-stone-100 min-h-screen transition-colors">
        {/* Reading Progress Bar */}
        <div className="fixed top-14 left-0 right-0 h-[2px] bg-stone-200 dark:bg-stone-800 z-40">
          <div
            className="h-full bg-[#C60000] transition-[width] duration-150"
            style={{ width: `${readProgress}%` }}
          />
        </div>

        <article className="max-w-4xl mx-auto px-5 sm:px-8 pt-10 pb-20">
          <button
            type="button"
            onClick={() => onSelectArticle(undefined)}
            className="inline-flex items-center gap-2 text-sm text-stone-600 dark:text-stone-400 hover:text-[#A30000] dark:hover:text-[#F87171] transition-colors mb-8 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t(($) => $.articles.backToList)}</span>
          </button>

          <header className="max-w-3xl">
            <div
              data-testid="article-reader-meta"
              className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400 font-mono mb-4"
            >
              <span className="text-[#A30000] dark:text-[#E04F4F] font-semibold">
                {deskLabel(selectedDesks[0] || "bastidores")}
              </span>
              <span aria-hidden="true">·</span>
              <span>{formatDateShort(selectedArticle.date, locale)}</span>
              <span aria-hidden="true">·</span>
              <span>{formatCompactReadingTime(selectedArticle.readingTime || "5 min")}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <span>{formatVisitCount(selectedArticleReads, locale)}</span>
                <Eye className="w-3.5 h-3.5" />
              </span>
            </div>

            <h1 className="font-serif text-3xl sm:text-5xl font-medium tracking-tight leading-[1.12] text-[#141414] dark:text-stone-50">
              {selectedArticle.title}
            </h1>

            <p className="mt-5 text-lg leading-relaxed text-stone-600 dark:text-stone-300">
              {selectedArticle.description}
            </p>

            <div className="mt-6 pt-5 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-4 text-xs text-stone-500 dark:text-stone-400">
              <div className="flex items-center gap-3">
                <ZauLogo
                  variant={theme === "dark" ? "light" : "dark"}
                  withBackdrop
                  className="w-8 h-8 shrink-0"
                />
                <div>
                  <p className="font-medium text-[#141414] dark:text-stone-200">
                    {selectedArticle.author || "Zau Julio"}
                  </p>
                  <p>{selectedDesks.map(deskLabel).join(" · ")}</p>
                </div>
              </div>

              {selectedArticle.repo && (
                <a
                  href={selectedArticle.repo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#141414] dark:text-stone-200 font-medium hover:text-[#A30000] dark:hover:text-[#F87171] transition-colors"
                >
                  <span>{t(($) => $.articles.viewRepo)}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </header>

          {/* Editorial Hero Figure */}
          <figure className="mt-8 mb-12 max-w-4xl">
            {selectedCover ? (
              <div className="aspect-[16/9] rounded-xl overflow-hidden bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
                <ZoomableImage
                  src={selectedCover}
                  alt={selectedArticle.title}
                  caption={selectedArticle.title}
                  fill
                  loading="eager"
                />
              </div>
            ) : (
              <AnimatedHeroFallback
                variant="article"
                kicker={deskLabel(selectedDesks[0] || "bastidores")}
                title={selectedArticle.title}
                className="h-64 sm:h-80"
              />
            )}
            <figcaption className="mt-2.5 text-xs font-serif italic text-stone-500 dark:text-stone-400">
              {selectedArticle.title} — {selectedArticle.author || "Zau Julio"}
            </figcaption>
          </figure>

          <div className="max-w-[68ch] prose dark:prose-invert article-prose" lang={canonical}>
            <MdxRender
              content={getArticleContent(selectedArticle.slug, canonical)}
              components={[mdxComponents]}
            />
          </div>

          {nextArticle && nextArticle.slug !== selectedArticle.slug && (
            <div className="mt-14 pt-8 border-t border-stone-200 dark:border-stone-800">
              <p className="text-xs font-mono text-stone-500 dark:text-stone-400 mb-2">
                {t(($) => $.articles.upNext)}
              </p>
              <button
                type="button"
                onClick={() => {
                  onSelectArticle(nextArticle.slug);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="group text-left cursor-pointer"
              >
                <h3 className="font-serif text-2xl font-medium text-[#141414] dark:text-stone-100 group-hover:text-[#A30000] dark:group-hover:text-[#F87171] transition-colors">
                  {nextArticle.title}
                </h3>
                <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400">
                  {nextArticle.description}
                </p>
              </button>
            </div>
          )}
        </article>
      </div>
    );
  }

  const showFrontpageDropdown = viewMode === "frontpage" && dropdownOpen && trimmedQuery.length > 0;
  const dropdownArticles = hyperdownArticles.slice(0, 4);
  const dropdownSections = hyperdownSections.slice(0, 4);

  return (
    <div className="bg-[#F9F8F6] dark:bg-[#0D0D0E] text-[#141414] dark:text-stone-100 min-h-screen transition-colors">
      {/* Editorial Newsroom Masthead */}
      <section className="border-b-2 border-[#141414] dark:border-stone-700 bg-[#FFFFFF] dark:bg-[#121214]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-7">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <p className="text-xs font-mono text-[#A30000] dark:text-[#E04F4F] mb-2">
                {t(($) => $.articles.mastheadKicker)}
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight text-[#141414] dark:text-stone-50">
                {t(($) => $.articles.title)}
              </h1>
            </div>

            {/* Clean Newsroom Search (HyperDown FTS5 + "View All Results" Popover on Frontpage) */}
            <div ref={searchContainerRef} className="relative w-full md:w-96">
              <label htmlFor="article-search" className="sr-only">
                {t(($) => $.articles.searchLabel)}
              </label>
              {searchingArticles ? (
                <Loader2 className="w-4 h-4 text-stone-400/75 animate-spin absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              ) : (
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              )}
              <input
                id="article-search"
                data-testid="articles-search-input"
                type="text"
                value={query}
                onFocus={() => {
                  if (viewMode === "frontpage" && query.trim().length > 0) {
                    setDropdownOpen(true);
                  }
                }}
                onChange={(e) => {
                  const next = e.target.value;
                  setQuery(next);
                  if (viewMode === "frontpage") {
                    setDropdownOpen(next.trim().length > 0);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && query.trim().length > 0) {
                    e.preventDefault();
                    openListView(query);
                  } else if (e.key === "Escape") {
                    setDropdownOpen(false);
                  }
                }}
                placeholder={t(($) => $.articles.searchPlaceholder)}
                className="w-full pl-10 pr-9 py-2.5 text-sm bg-[#F9F8F6] dark:bg-[#19191C] border border-stone-300 dark:border-stone-700 text-[#141414] dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 rounded-lg focus:outline-none focus:border-[#141414] dark:focus:border-stone-400 transition-colors"
              />
              {query && (
                <button
                  type="button"
                  data-testid="articles-search-clear"
                  onClick={() => {
                    setQuery("");
                    setDropdownOpen(false);
                  }}
                  aria-label={t(($) => $.articles.clearSearch)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-[#141414] dark:hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              {/* Live HyperDown FTS5 Dropdown Preview with "Ver todos os resultados" */}
              {showFrontpageDropdown && (
                <div
                  data-testid="articles-search-dropdown"
                  className="absolute left-0 right-0 top-full mt-2 z-50 rounded-xl border border-stone-200 dark:border-stone-800 bg-[#FFFFFF] dark:bg-[#141417] shadow-xl overflow-hidden"
                >
                  {searchingArticles ? (
                    <div className="px-4 py-4 flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                      <Loader2 className="w-3.5 h-3.5 animate-spin opacity-70" />
                      <span>{t(($) => $.articles.searchLoading)}</span>
                    </div>
                  ) : dropdownArticles.length === 0 && dropdownSections.length === 0 ? (
                    <div className="px-4 py-4 text-xs text-stone-500 dark:text-stone-400">
                      {t(($) => $.articles.empty)}
                    </div>
                  ) : (
                    <div className="max-h-80 overflow-y-auto divide-y divide-stone-100 dark:divide-stone-800/80">
                      {dropdownArticles.length > 0 && (
                        <div className="p-2">
                          <p className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.14em] text-stone-400 dark:text-stone-500">
                            {t(($) => $.articles.searchArticles)}
                          </p>
                          <ul className="space-y-0.5">
                            {dropdownArticles.map((item) => (
                              <li key={item.slug}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDropdownOpen(false);
                                    onSelectArticle(item.slug);
                                  }}
                                  className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800/80 transition-colors flex items-start gap-2.5 cursor-pointer"
                                >
                                  <FileText className="w-3.5 h-3.5 mt-0.5 text-[#A30000] dark:text-[#E04F4F] shrink-0" />
                                  <span className="min-w-0 flex-1 overflow-hidden">
                                    <span className="block text-sm font-medium text-[#141414] dark:text-stone-100 truncate">
                                      {item.title}
                                    </span>
                                    <span className="block text-xs text-stone-500 dark:text-stone-400 truncate">
                                      {item.description}
                                    </span>
                                  </span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {dropdownSections.length > 0 && (
                        <div className="p-2">
                          <p className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.14em] text-stone-400 dark:text-stone-500">
                            {t(($) => $.articles.searchSections)}
                          </p>
                          <ul className="space-y-0.5">
                            {dropdownSections.map((sec) => (
                              <li key={`${sec.slug}:${sec.headingId}`}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDropdownOpen(false);
                                    onSelectArticle(sec.slug, sec.headingId);
                                  }}
                                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800/80 transition-colors flex items-center gap-2 cursor-pointer"
                                >
                                  <Hash className="w-3 h-3 text-stone-400 shrink-0" />
                                  <span className="text-xs text-stone-700 dark:text-stone-300 truncate">
                                    {sec.title}
                                  </span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Footer CTA switching Articles Home -> Full List View */}
                  <div className="border-t border-stone-200 dark:border-stone-800 bg-[#F9F8F6] dark:bg-[#19191D] px-3 py-2">
                    <button
                      type="button"
                      data-testid="articles-search-view-all"
                      onClick={() => openListView(query)}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs font-medium text-[#A30000] dark:text-[#F87171] hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                    >
                      <span>
                        {t(($) => $.articles.viewAllResults, {
                          count: hyperdownArticles.length,
                        })}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Tech-Agnostic Editorial Desks Filter Strip + Frontpage/List Switcher */}
          <div className="mt-7 pt-4 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar min-w-0">
              <button
                type="button"
                onClick={() => setSelectedDesk(null)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedDesk === null
                    ? "bg-[#141414] dark:bg-stone-100 text-white dark:text-[#141414]"
                    : "text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 hover:text-[#141414] dark:hover:text-white"
                }`}
              >
                {t(($) => $.articles.allDesks)}
              </button>
              {EDITORIAL_DESK_IDS.map((deskId) => (
                <button
                  key={deskId}
                  type="button"
                  onClick={() => setSelectedDesk(selectedDesk === deskId ? null : deskId)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedDesk === deskId
                      ? "bg-[#C60000] text-white"
                      : "text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 hover:text-[#141414] dark:hover:text-white"
                  }`}
                >
                  {deskLabel(deskId)}
                </button>
              ))}
            </div>

            {viewMode === "frontpage" ? (
              <button
                type="button"
                data-testid="articles-view-all-btn"
                onClick={() => openListView()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 text-[#141414] dark:text-stone-200 hover:border-[#141414] dark:hover:border-stone-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <List className="w-3.5 h-3.5" />
                <span>{t(($) => $.articles.viewAllArticles)}</span>
              </button>
            ) : (
              <button
                type="button"
                data-testid="articles-back-frontpage-btn"
                onClick={returnToFrontPage}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 text-[#141414] dark:text-stone-200 hover:border-[#141414] dark:hover:border-stone-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>{t(($) => $.articles.backToFrontPage)}</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Body: Dedicated Search/All List View vs. Rotating-Hero Editorial Front Page */}
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 sm:py-12">
        {viewMode === "list" ? (
          <section data-testid="articles-list-view" className="max-w-5xl mx-auto">
            <div className="flex flex-wrap items-baseline justify-between gap-4 pb-6 border-b border-stone-300 dark:border-stone-800">
              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#141414] dark:text-stone-50">
                {trimmedQuery
                  ? t(($) => $.articles.searchResultsFor, { query: trimmedQuery })
                  : t(($) => $.articles.allArticlesList)}
              </h2>
              <p className="text-xs font-mono text-stone-500 dark:text-stone-400 tabular-nums">
                {listArticles.length === 1
                  ? t(($) => $.articles.resultsCountSingle)
                  : t(($) => $.articles.resultsCount, { count: listArticles.length })}
              </p>
            </div>

            {listArticles.length === 0 ? (
              <div className="mt-8 py-16 text-center border border-stone-200 dark:border-stone-800 rounded-xl bg-[#FFFFFF] dark:bg-[#141416]">
                <p className="font-serif text-xl text-[#141414] dark:text-stone-100">
                  {t(($) => $.articles.empty)}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setSelectedDesk(null);
                  }}
                  className="mt-4 px-4 py-2 text-xs font-medium bg-[#141414] dark:bg-stone-100 text-white dark:text-[#141414] rounded-lg cursor-pointer"
                >
                  {t(($) => $.articles.resetFilters)}
                </button>
              </div>
            ) : (
              <div className="divide-y divide-stone-200 dark:divide-stone-800">
                {listArticles.map((article) => {
                  const articleDesks = resolveArticleDesks(article);
                  const articleCover = resolveArticleCover(article.cover);
                  const articleSections = trimmedQuery
                    ? (sectionsBySlug.get(article.slug) ?? [])
                    : [];

                  return (
                    <article
                      key={article.slug}
                      data-testid={`article-list-item-${article.slug}`}
                      className="py-7 flex flex-col sm:flex-row gap-6 items-start"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectArticle(article.slug)}
                        className="group w-full sm:w-52 md:w-60 shrink-0 cursor-pointer text-left"
                      >
                        {articleCover ? (
                          <div className="aspect-[16/10] rounded-lg overflow-hidden bg-stone-200 dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
                            <SmartImage
                              src={getThumbnailSrc(articleCover)}
                              alt={article.title}
                              darkFallback={theme === "dark"}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                            />
                          </div>
                        ) : (
                          <AnimatedHeroFallback
                            variant="article"
                            kicker={deskLabel(articleDesks[0] || "bastidores")}
                            title={article.title}
                            className="aspect-[16/10]"
                          />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-stone-500 dark:text-stone-400 mb-2">
                          <span className="text-[#A30000] dark:text-[#E04F4F] font-semibold">
                            {deskLabel(articleDesks[0] || "bastidores")}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatDateShort(article.date, locale)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatCompactReadingTime(article.readingTime || "5 min")}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <span>
                              {formatVisitCount(
                                getPathVisitCount(`/articles/${article.slug}`),
                                locale,
                              )}
                            </span>
                            <Eye className="w-3.5 h-3.5" />
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onSelectArticle(article.slug)}
                          className="group text-left block w-full cursor-pointer"
                        >
                          <h3 className="font-serif text-2xl font-medium leading-snug text-[#141414] dark:text-stone-100 group-hover:text-[#A30000] dark:group-hover:text-[#F87171] transition-colors">
                            {article.title}
                          </h3>
                          <p className="mt-2 text-sm text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed">
                            {article.description}
                          </p>
                        </button>

                        {/* Matched HyperDown Section Deep-Links */}
                        {articleSections.length > 0 && (
                          <div className="mt-3 flex flex-wrap items-center gap-1.5">
                            {articleSections.map((sec) => (
                              <button
                                key={`${sec.slug}:${sec.headingId}`}
                                type="button"
                                onClick={() => onSelectArticle(sec.slug, sec.headingId)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-mono bg-stone-200/70 dark:bg-stone-800/80 text-stone-700 dark:text-stone-300 hover:bg-[#C60000]/12 hover:text-[#A30000] dark:hover:text-[#F87171] transition-colors cursor-pointer"
                              >
                                <Hash className="w-3 h-3 opacity-65" />
                                <span className="max-w-[240px] truncate">{sec.title}</span>
                              </button>
                            ))}
                          </div>
                        )}

                        {article.tags && article.tags.length > 0 && (
                          <p className="mt-3 text-[11px] font-mono text-stone-500 dark:text-stone-500">
                            {article.tags.slice(0, 5).join(" · ")}
                          </p>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        ) : frontpageArticles.length === 0 ? (
          <div className="py-16 text-center border border-stone-200 dark:border-stone-800 rounded-xl bg-[#FFFFFF] dark:bg-[#141416]">
            <p className="font-serif text-xl text-[#141414] dark:text-stone-100">
              {t(($) => $.articles.empty)}
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedDesk(null);
              }}
              className="mt-4 px-4 py-2 text-xs font-medium bg-[#141414] dark:bg-stone-100 text-white dark:text-[#141414] rounded-lg cursor-pointer"
            >
              {t(($) => $.articles.resetFilters)}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
            {/* Main Editorial Column */}
            <div className="lg:col-span-8 space-y-10">
              {leadArticle && (
                <article
                  ref={heroContainerRef}
                  data-testid="articles-hero-rotator"
                  data-hero-slug={leadArticle.slug}
                  className="pb-10 border-b border-stone-300 dark:border-stone-800"
                >
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={leadArticle.slug}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectArticle(leadArticle.slug)}
                        className="group text-left block w-full cursor-pointer"
                      >
                        {leadCover ? (
                          <div className="aspect-[16/9] rounded-xl overflow-hidden bg-stone-200 dark:bg-stone-900 mb-6 border border-stone-200 dark:border-stone-800">
                            <SmartImage
                              src={getThumbnailSrc(leadCover)}
                              alt={leadArticle.title}
                              darkFallback={theme === "dark"}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                              loading="eager"
                            />
                          </div>
                        ) : (
                          <div className="mb-6">
                            <AnimatedHeroFallback
                              variant="article"
                              kicker={deskLabel(leadDesks[0] || "bastidores")}
                              title={leadArticle.title}
                              className="aspect-[16/9]"
                            />
                          </div>
                        )}
                        <div className="h-[236px] sm:h-[244px] flex flex-col overflow-hidden">
                          <div
                            data-testid="lead-article-meta"
                            className="flex flex-wrap items-center gap-2 text-xs font-mono text-stone-500 dark:text-stone-400 mb-3 shrink-0"
                          >
                            <span className="text-[#A30000] dark:text-[#E04F4F] font-semibold">
                              {deskLabel(leadDesks[0] || "bastidores")}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{formatDateShort(leadArticle.date, locale)}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {formatCompactReadingTime(leadArticle.readingTime || "5 min")}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <span>
                                {formatVisitCount(
                                  getPathVisitCount(`/articles/${leadArticle.slug}`),
                                  locale,
                                )}
                              </span>
                              <Eye className="w-3.5 h-3.5" />
                            </span>
                          </div>
                          <h2 className="font-serif text-2xl sm:text-[2.25rem] font-medium tracking-tight leading-[1.15] text-[#141414] dark:text-stone-50 group-hover:text-[#A30000] dark:group-hover:text-[#F87171] transition-colors line-clamp-2 shrink-0">
                            {leadArticle.title}
                          </h2>
                          <p className="mt-3 text-sm sm:text-base leading-relaxed text-stone-600 dark:text-stone-400 max-w-2xl line-clamp-3">
                            {leadArticle.description}
                          </p>
                          <p className="mt-auto pt-3 text-xs text-stone-500 dark:text-stone-500 truncate shrink-0">
                            {leadDesks.map(deskLabel).join(" · ")}
                          </p>
                        </div>
                      </button>
                    </motion.div>
                  </AnimatePresence>

                  {/* Subtle Editorial Hero Rotation Controls & Progress Indicators */}
                  {heroCount > 1 && (
                    <div className="mt-6 pt-4 border-t border-stone-200/80 dark:border-stone-800/80 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-1.5 flex-1 max-w-xs">
                        {heroArticles.map((item, idx) => {
                          const active = idx === activeHeroIndex;
                          return (
                            <button
                              key={item.slug}
                              type="button"
                              data-testid={`hero-dot-${idx}`}
                              aria-label={item.title}
                              aria-current={active ? "true" : undefined}
                              onClick={() => setHeroIndex(idx)}
                              className="group py-2 flex-1 cursor-pointer"
                            >
                              <span className="block h-[2px] w-full rounded-full bg-stone-300 dark:bg-stone-800 overflow-hidden relative">
                                {active && (
                                  <motion.span
                                    key={`${leadArticle.slug}-${heroPaused ? "paused" : "play"}`}
                                    initial={{ scaleX: 0 }}
                                    animate={{ scaleX: heroPaused ? 0.35 : 1 }}
                                    transition={
                                      heroPaused
                                        ? { duration: 0.2 }
                                        : { duration: HERO_ROTATION_MS / 1000, ease: "linear" }
                                    }
                                    style={{ transformOrigin: "left center" }}
                                    className="absolute inset-0 bg-[#C60000]"
                                  />
                                )}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          data-testid="hero-counter"
                          className="text-[11px] font-mono text-stone-500 dark:text-stone-400 tabular-nums"
                        >
                          {String(activeHeroIndex + 1).padStart(2, "0")} /{" "}
                          {String(heroCount).padStart(2, "0")}
                        </span>
                        <button
                          type="button"
                          data-testid="hero-prev-btn"
                          onClick={() => setHeroIndex((prev) => (prev - 1 + heroCount) % heroCount)}
                          aria-label={t(($) => $.articles.prevHero)}
                          className="w-7 h-7 rounded-md border border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-400 hover:text-[#141414] dark:hover:text-white hover:border-[#141414] dark:hover:border-stone-500 inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          data-testid="hero-next-btn"
                          onClick={() => setHeroIndex((prev) => (prev + 1) % heroCount)}
                          aria-label={t(($) => $.articles.nextHero)}
                          className="w-7 h-7 rounded-md border border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-400 hover:text-[#141414] dark:hover:text-white hover:border-[#141414] dark:hover:border-stone-500 inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              )}

              {secondaryArticles.length > 0 && (
                <div
                  data-testid="articles-below-grid"
                  className="grid grid-cols-1 sm:grid-cols-2 gap-8"
                >
                  {secondaryArticles.map((article) => {
                    const articleDesks = resolveArticleDesks(article);
                    const articleCover = resolveArticleCover(article.cover);
                    return (
                      <article
                        key={article.slug}
                        className="pb-6 border-b border-stone-200 dark:border-stone-800 flex flex-col justify-between"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectArticle(article.slug)}
                          className="group text-left block w-full cursor-pointer"
                        >
                          {articleCover ? (
                            <div className="aspect-[4/3] rounded-lg overflow-hidden bg-stone-200 dark:bg-stone-900 mb-4 border border-stone-200 dark:border-stone-800">
                              <SmartImage
                                src={getThumbnailSrc(articleCover)}
                                alt={article.title}
                                darkFallback={theme === "dark"}
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                              />
                            </div>
                          ) : (
                            <div className="mb-4">
                              <AnimatedHeroFallback
                                variant="article"
                                kicker={deskLabel(articleDesks[0] || "bastidores")}
                                title={article.title}
                                className="aspect-[4/3]"
                              />
                            </div>
                          )}
                          <div className="flex items-center gap-2 text-xs font-mono text-stone-500 dark:text-stone-400 mb-2">
                            <span className="text-[#A30000] dark:text-[#E04F4F]">
                              {deskLabel(articleDesks[0] || "bastidores")}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{formatDateShort(article.date, locale)}</span>
                          </div>
                          <h3 className="font-serif text-xl font-medium leading-snug text-[#141414] dark:text-stone-100 group-hover:text-[#A30000] dark:group-hover:text-[#F87171] transition-colors">
                            {article.title}
                          </h3>
                          <p className="mt-2 text-sm text-stone-600 dark:text-stone-400 line-clamp-3 leading-relaxed">
                            {article.description}
                          </p>
                        </button>
                        <div className="mt-4 flex items-center gap-2 text-xs font-mono text-stone-500 dark:text-stone-500 tabular-nums">
                          <span>{formatCompactReadingTime(article.readingTime || "5 min")}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <span>
                              {formatVisitCount(
                                getPathVisitCount(`/articles/${article.slug}`),
                                locale,
                              )}
                            </span>
                            <Eye className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Sidebar */}
            <aside className="lg:col-span-4 lg:border-l lg:border-stone-200 dark:lg:border-stone-800 lg:pl-8 space-y-10">
              <div>
                <h2 className="text-xs font-mono tracking-wider text-[#A30000] dark:text-[#E04F4F] pb-3 border-b border-[#141414] dark:border-stone-700">
                  {t(($) => $.articles.mostRead)}
                </h2>
                <ol className="divide-y divide-stone-200 dark:divide-stone-800">
                  {articles.map((item, idx) => (
                    <li key={item.slug} className="py-4">
                      <button
                        type="button"
                        onClick={() => onSelectArticle(item.slug)}
                        className="group text-left flex items-start gap-4 w-full cursor-pointer"
                      >
                        <span className="font-serif text-2xl font-medium text-stone-300 dark:text-stone-700 group-hover:text-[#A30000] dark:group-hover:text-[#E04F4F] tabular-nums leading-none pt-0.5 transition-colors">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <div>
                          <h3 className="text-sm font-semibold leading-snug text-[#141414] dark:text-stone-200 group-hover:text-[#A30000] dark:group-hover:text-[#F87171] transition-colors">
                            {item.title}
                          </h3>
                          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                            {formatDateShort(item.date, locale)} ·{" "}
                            {formatCompactReadingTime(item.readingTime || "5 min")}
                          </p>
                        </div>
                      </button>
                    </li>
                  ))}
                </ol>
              </div>

              <div>
                <div className="flex items-center justify-between pb-3 border-b border-stone-300 dark:border-stone-800">
                  <h2 className="text-xs font-mono tracking-wider text-[#141414] dark:text-stone-200">
                    {t(($) => $.articles.reviewsRail)}
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate("reviews")}
                    className="text-xs text-[#A30000] dark:text-[#E04F4F] hover:underline cursor-pointer"
                  >
                    {t(($) => $.articles.viewAll)}
                  </button>
                </div>
                <div className="divide-y divide-stone-200 dark:divide-stone-800">
                  {reviews.map((rev) => (
                    <button
                      key={rev.slug}
                      type="button"
                      onClick={() => onNavigate("reviews", rev.slug)}
                      className="py-4 text-left block w-full group cursor-pointer"
                    >
                      <p className="text-[11px] font-mono text-stone-500 dark:text-stone-400 mb-1">
                        {rev.type === "book"
                          ? t(($) => $.reviews.books)
                          : rev.type === "movie"
                            ? t(($) => $.reviews.movies)
                            : t(($) => $.reviews.games)}{" "}
                        · {formatDateShort(rev.date, locale)}
                      </p>
                      <h3 className="font-serif text-base font-medium text-[#141414] dark:text-stone-200 group-hover:text-[#A30000] dark:group-hover:text-[#F87171] transition-colors">
                        {rev.title}
                      </h3>
                    </button>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
