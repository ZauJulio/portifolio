import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { MdxRender, type ArticleMeta, type ReviewMeta } from "@indago/hyper-down";
import { ArrowLeft, ArrowUpRight, Eye, Loader2, Search, X } from "lucide-react";

import type { RouteId, ThemeMode } from "@/components/design/Header";
import { SmartImage } from "@/components/design/SmartImage";
import { ZauLogo } from "@/components/icons/Logo";
import { AnimatedHeroFallback } from "@/components/ilustrations/AnimatedHeroFallback";
import { mdxComponents } from "@/components/mdx/mdx-components";
import { ZoomableImage } from "@/components/mdx/ZoomableImage";
import { useHyperdownSearch } from "@/hooks/use-hyperdown-search";
import type { Locale } from "@/i18n";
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
import { getThumbnailSrc } from "@/utils/thumbnailUrl";

interface ArticlesPageProps {
  locale: Locale;
  theme: ThemeMode;
  articles: ArticleMeta[];
  reviews?: ReviewMeta[];
  initialSearchQuery?: string;
  activeSlug?: string;
  onSelectArticle: (slug?: string) => void;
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
  reviews = [],
  initialSearchQuery = "",
  activeSlug,
  onSelectArticle,
  onNavigate,
}: ArticlesPageProps) {
  const { t } = useTranslation();
  const canonical = locale === "pt" ? "pt-BR" : "en";
  const [query, setQuery] = useState(initialSearchQuery);
  const [selectedDesk, setSelectedDesk] = useState<EditorialDeskId | null>(null);
  const [readProgress, setReadProgress] = useState(0);

  const { items: hyperdownArticles, loading: searchingArticles } = useHyperdownSearch<ArticleMeta>({
    scope: "articles",
    query,
    locale,
    initialItems: articles,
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

  const filtered = useMemo(
    () => filterArticles(hyperdownArticles, "", selectedDesk),
    [hyperdownArticles, selectedDesk],
  );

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

  // Full Editorial Article Reader View (reuses V1 HyperDown MdxRender)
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

          <div className="max-w-[68ch] prose dark:prose-invert">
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

  const leadArticle = filtered[0];
  const leadDesks = leadArticle ? resolveArticleDesks(leadArticle) : [];
  const leadCover = leadArticle ? resolveArticleCover(leadArticle.cover) : null;
  const secondaryArticles = filtered.slice(1);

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

            {/* Clean Newsroom Search (HyperDown FTS5) */}
            <div className="relative w-full md:w-80">
              <label htmlFor="article-search" className="sr-only">
                {t(($) => $.articles.searchLabel)}
              </label>
              {searchingArticles ? (
                <Loader2 className="w-4 h-4 text-stone-400 animate-spin absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              ) : (
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              )}
              <input
                id="article-search"
                data-testid="articles-search-input"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t(($) => $.articles.searchPlaceholder)}
                className="w-full pl-10 pr-9 py-2.5 text-sm bg-[#F9F8F6] dark:bg-[#19191C] border border-stone-300 dark:border-stone-700 text-[#141414] dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 rounded-lg focus:outline-none focus:border-[#141414] dark:focus:border-stone-400 transition-colors"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label={t(($) => $.articles.clearSearch)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-[#141414] dark:hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Tech-Agnostic Editorial Desks Filter Strip */}
          <div className="mt-7 pt-4 border-t border-stone-200 dark:border-stone-800 flex items-center gap-2 overflow-x-auto no-scrollbar">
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
        </div>
      </section>

      {/* Editorial Broadsheet Body */}
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 sm:py-12">
        {filtered.length === 0 ? (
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
                <article className="pb-10 border-b border-stone-300 dark:border-stone-800">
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
                    <div
                      data-testid="lead-article-meta"
                      className="flex flex-wrap items-center gap-2 text-xs font-mono text-stone-500 dark:text-stone-400 mb-3"
                    >
                      <span className="text-[#A30000] dark:text-[#E04F4F] font-semibold">
                        {deskLabel(leadDesks[0] || "bastidores")}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDateShort(leadArticle.date, locale)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatCompactReadingTime(leadArticle.readingTime || "5 min")}</span>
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
                    <h2 className="font-serif text-3xl sm:text-[2.25rem] font-medium tracking-tight leading-[1.15] text-[#141414] dark:text-stone-50 group-hover:text-[#A30000] dark:group-hover:text-[#F87171] transition-colors">
                      {leadArticle.title}
                    </h2>
                    <p className="mt-3.5 text-base leading-relaxed text-stone-600 dark:text-stone-400 max-w-2xl">
                      {leadArticle.description}
                    </p>
                    <p className="mt-4 text-xs text-stone-500 dark:text-stone-500">
                      {leadDesks.map(deskLabel).join(" · ")}
                    </p>
                  </button>
                </article>
              )}

              {secondaryArticles.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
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
