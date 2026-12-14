import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { MdxRender, type ReviewMeta } from "@indago/hyper-down";
import { ArrowLeft, ArrowUpRight, Loader2, Search, X } from "lucide-react";

import type { RouteId } from "@/components/design/Header";
import { AnimatedHeroFallback } from "@/components/ilustrations/AnimatedHeroFallback";
import { mdxComponents } from "@/components/mdx/mdx-components";
import { useHyperdownSearch } from "@/hooks/use-hyperdown-search";
import type { Locale } from "@/i18n";
import { getReviewContent } from "@/pages/reviews/data";
import { formatDateShort } from "@/utils/dateFormat";
import { formatVisitCount, usePathCount, useVisitCounts } from "@/utils/editorialAnalytics";

interface ReviewsPageProps {
  locale: Locale;
  reviews: ReviewMeta[];
  initialFilteredReviews?: ReviewMeta[];
  activeSlug?: string;
  initialSearchQuery?: string;
  onSelectReview: (slug?: string) => void;
  onNavigate: (route: RouteId) => void;
}

export function ReviewsPage({
  locale,
  reviews,
  initialFilteredReviews,
  activeSlug,
  initialSearchQuery = "",
  onSelectReview,
  onNavigate,
}: ReviewsPageProps) {
  const { t } = useTranslation();
  const canonical = locale === "pt" ? "pt-BR" : "en";
  const [filter, setFilter] = useState<"all" | "book" | "movie" | "game">("all");
  const [query, setQuery] = useState(initialSearchQuery);

  const { items: hyperdownReviews, loading: searchingReviews } = useHyperdownSearch<ReviewMeta>({
    scope: "reviews",
    query,
    locale,
    initialItems: reviews,
    initialSearchQuery,
    initialSearchResults: initialFilteredReviews,
    type: filter,
  });

  const selected: ReviewMeta | undefined = activeSlug
    ? reviews.find((r) => r.slug === activeSlug)
    : undefined;

  const getVisitCount = useVisitCounts();
  const selectedReviewReads = usePathCount(
    selected ? `/reviews/${selected.slug}` : "/reviews",
    Boolean(selected),
    "review",
  );

  const filtered = useMemo(
    () => (filter === "all" ? hyperdownReviews : hyperdownReviews.filter((r) => r.type === filter)),
    [hyperdownReviews, filter],
  );

  const typeLabel = (type: ReviewMeta["type"]) => {
    if (type === "book") return t(($) => $.reviews.books);
    if (type === "movie") return t(($) => $.reviews.movies);
    return t(($) => $.reviews.games);
  };

  const targetRoute = (type: ReviewMeta["type"]): RouteId => {
    if (type === "book") return "books";
    if (type === "movie") return "cinema";
    return "games";
  };

  if (selected) {
    return (
      <div className="bg-[#FFFFFF] dark:bg-[#0D0D0E] text-[#141414] dark:text-stone-100 min-h-screen transition-colors">
        <article className="max-w-3xl mx-auto px-5 sm:px-8 pt-10 pb-20">
          <button
            type="button"
            onClick={() => onSelectReview(undefined)}
            className="inline-flex items-center gap-2 text-sm text-stone-600 dark:text-stone-400 hover:text-[#A30000] dark:hover:text-[#F87171] transition-colors mb-8 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t(($) => $.reviews.backToList)}</span>
          </button>

          <p className="text-xs font-mono text-[#A30000] dark:text-[#E04F4F] mb-3">
            {typeLabel(selected.type)} · {formatDateShort(selected.date, locale)} ·{" "}
            <span className="text-stone-500 dark:text-stone-400 tabular-nums">
              {formatVisitCount(selectedReviewReads, locale)}{" "}
              {selectedReviewReads === 1
                ? t(($) => $.analytics.readSingle)
                : t(($) => $.analytics.reads)}
            </span>
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-medium tracking-tight leading-tight text-[#141414] dark:text-stone-50">
            {selected.title}
          </h1>
          <p className="mt-4 text-lg text-stone-600 dark:text-stone-300 leading-relaxed pb-6 border-b border-stone-200 dark:border-stone-800">
            {selected.description}
          </p>

          <div className="mt-8">
            <AnimatedHeroFallback
              variant={
                selected.type === "book"
                  ? "book"
                  : selected.type === "movie"
                    ? "movie"
                    : selected.type === "game"
                      ? "game"
                      : "review"
              }
              kicker={typeLabel(selected.type)}
              title={selected.title}
              className="h-52 sm:h-64"
            />
          </div>

          <div className="mt-8 prose dark:prose-invert max-w-none">
            <MdxRender
              content={getReviewContent(selected.slug, canonical)}
              components={[mdxComponents]}
            />
          </div>

          <div className="mt-12 pt-6 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between">
            <button
              type="button"
              onClick={() => onNavigate(targetRoute(selected.type))}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#141414] dark:text-stone-200 hover:text-[#A30000] dark:hover:text-[#F87171] cursor-pointer"
            >
              <span>{t(($) => $.reviews.visitSpace, { name: typeLabel(selected.type) })}</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </article>
      </div>
    );
  }

  return (
    <div className="bg-[#F9F8F6] dark:bg-[#0D0D0E] text-[#141414] dark:text-stone-100 min-h-screen transition-colors">
      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-14">
        <p className="text-xs font-mono text-[#A30000] dark:text-[#E04F4F] mb-2">
          {t(($) => $.reviews.kicker)}
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-medium tracking-tight">
          {t(($) => $.reviews.title)}
        </h1>
        <p className="mt-3 text-base text-stone-600 dark:text-stone-400 max-w-xl">
          {t(($) => $.reviews.subtitle)}
        </p>

        {/* Filter Tabs + HyperDown FTS5 Search Bar */}
        <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 p-1 bg-stone-200/70 dark:bg-stone-900 border border-transparent dark:border-stone-800 rounded-lg w-fit">
            {(
              [
                { id: "all", label: t(($) => $.reviews.all) },
                { id: "book", label: t(($) => $.reviews.books) },
                { id: "movie", label: t(($) => $.reviews.movies) },
                { id: "game", label: t(($) => $.reviews.games) },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  filter === tab.id
                    ? "bg-[#FFFFFF] dark:bg-stone-100 text-[#141414] shadow-xs"
                    : "text-stone-600 dark:text-stone-400 hover:text-[#141414] dark:hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-80">
            <label htmlFor="reviews-search" className="sr-only">
              {t(($) => $.reviews.searchPlaceholder)}
            </label>
            {searchingReviews ? (
              <Loader2 className="w-4 h-4 text-stone-400/75 animate-spin absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            ) : (
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            )}
            <input
              id="reviews-search"
              data-testid="reviews-search-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t(($) => $.reviews.searchPlaceholder)}
              className="w-full pl-10 pr-9 py-2.5 text-sm bg-[#FFFFFF] dark:bg-[#19191C] border border-stone-300 dark:border-stone-700 text-[#141414] dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 rounded-lg focus:outline-none focus:border-[#141414] dark:focus:border-stone-400 transition-colors"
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

        {filtered.length === 0 ? (
          <div className="mt-10 py-16 text-center border-t border-stone-200 dark:border-stone-800">
            <p className="font-serif text-xl text-stone-700 dark:text-stone-300">
              {t(($) => $.reviews.noReviews)}
            </p>
            {(query.trim() || filter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setFilter("all");
                }}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg border border-stone-300 dark:border-stone-700 text-[#141414] dark:text-stone-200 hover:border-[#141414] dark:hover:border-stone-400 transition-colors cursor-pointer"
              >
                {t(($) => $.articles.resetFilters)}
              </button>
            )}
          </div>
        ) : (
          <div className="mt-10 divide-y divide-stone-200 dark:divide-stone-800 border-t border-stone-200 dark:border-stone-800">
            {filtered.map((rev) => (
              <article key={rev.slug} className="py-8">
                <button
                  type="button"
                  onClick={() => onSelectReview(rev.slug)}
                  className="group text-left block w-full cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-xs font-mono text-stone-500 dark:text-stone-400 mb-2">
                    <span className="text-[#A30000] dark:text-[#E04F4F]">
                      {typeLabel(rev.type)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDateShort(rev.date, locale)}</span>
                    {rev.tags && rev.tags.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{rev.tags.join(" / ")}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {formatVisitCount(getVisitCount(`/reviews/${rev.slug}`), locale)}{" "}
                      {t(($) => $.analytics.reads)}
                    </span>
                  </div>
                  <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#141414] dark:text-stone-100 group-hover:text-[#A30000] dark:group-hover:text-[#F87171] transition-colors">
                    {rev.title}
                  </h2>
                  <p className="mt-2.5 text-sm sm:text-base text-stone-600 dark:text-stone-400 max-w-2xl leading-relaxed">
                    {rev.description}
                  </p>
                </button>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
