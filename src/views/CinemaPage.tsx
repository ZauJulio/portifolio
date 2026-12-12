import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import enMoviesJson from "@content/movies/en/movies.json";
import ptBRMoviesJson from "@content/movies/pt-BR/movies.json";
import { MdxRender, type ReviewMeta } from "@indago/hyper-down";
import { ArrowUpRight, BookOpen, Play, Search, Star, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { SmartImage } from "@/components/design/SmartImage";
import { mdxComponents } from "@/components/mdx/mdx-components";
import type { Locale } from "@/i18n";
import { getReviewContent } from "@/pages/reviews/data";
import { formatPlatformLabel } from "@/utils/dateFormat";
import { trackPathVisit } from "@/utils/editorialAnalytics";
import { preloadImages } from "@/utils/imagePreloader";
import { getThumbnailSrc } from "@/utils/thumbnailUrl";

import type { Movie } from "@indago/hyper-json";

interface CinemaPageProps {
  locale: Locale;
  reviews?: ReviewMeta[];
  initialMovieId?: string;
}

export function CinemaPage({ locale, reviews = [], initialMovieId }: CinemaPageProps) {
  const { t } = useTranslation();
  const canonical = locale === "pt" ? "pt-BR" : "en";
  const movies: Movie[] = useMemo(
    () => (locale === "pt" ? ptBRMoviesJson.items : enMoviesJson.items),
    [locale],
  );
  const [kindFilter, setKindFilter] = useState<"all" | Movie["kind"]>("all");
  const [query, setQuery] = useState("");
  const [featuredId, setFeaturedId] = useState<string>(initialMovieId || "interstellar");
  const [reviewOpen, setReviewOpen] = useState(false);

  const featured: Movie = movies.find((m) => m.id === featuredId) || movies[0];

  // Eagerly warm every movie/series/anime thumbnail cover so browsing rails feels instant
  useEffect(() => {
    preloadImages(
      movies.map((m) => getThumbnailSrc(m.cover)),
      movies.length,
    );
  }, [movies]);

  const linkedReview = useMemo(
    () => reviews.find((r) => r.type === "movie" && r.subjectId === featured.id),
    [reviews, featured.id],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return movies.filter((item) => {
      if (kindFilter !== "all" && item.kind !== kindFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.genre.toLowerCase().includes(q) ||
        (item.description || "").toLowerCase().includes(q)
      );
    });
  }, [movies, kindFilter, query]);

  const railFilms = t(($) => $.movies.railFilms);
  const railSeries = t(($) => $.movies.railSeries);
  const railAnime = t(($) => $.movies.railAnime);

  const rails = useMemo(() => {
    const defs: { kind: Movie["kind"]; title: string }[] = [
      { kind: "movie", title: railFilms },
      { kind: "series", title: railSeries },
      { kind: "anime", title: railAnime },
    ];
    return defs
      .map((d) => ({
        ...d,
        items: filtered.filter((m) => m.kind === d.kind),
      }))
      .filter((r) => r.items.length > 0);
  }, [filtered, railAnime, railFilms, railSeries]);

  const trailerLink = featured.links?.find((l) => l.platform === "youtube");
  const watchLinks = featured.links?.filter((l) => l.platform !== "youtube") || [];

  const kindLabel = (kind: Movie["kind"]) => {
    if (kind === "movie") return t(($) => $.movies.film);
    if (kind === "series") return t(($) => $.movies.series);
    return t(($) => $.movies.anime);
  };

  return (
    <div className="bg-[#F6F4EF] dark:bg-[#0B0B0D] text-[#141414] dark:text-stone-100 min-h-screen pb-20 transition-colors duration-200">
      {/* Cinematic Streaming Hero Spotlight */}
      <section
        data-testid="streaming-hero-spotlight"
        className="relative overflow-hidden border-b border-stone-200 dark:border-stone-800/80"
      >
        {/* Mobile Top-Half Cover Backdrop with Smooth Vertical Fade Into Background */}
        <div
          data-testid="cinema-mobile-backdrop"
          className="lg:hidden absolute inset-x-0 top-0 h-[360px] sm:h-[400px] pointer-events-none select-none overflow-hidden"
        >
          <SmartImage
            src={getThumbnailSrc(featured.cover)}
            alt=""
            darkFallback
            liquidGlass={false}
            loading="eager"
            className="w-full h-full object-cover object-top"
          />
          {/* Smooth dissolve from upper half down into the page canvas */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-[#F6F4EF]/70 via-52% to-[#F6F4EF] dark:from-black/15 dark:via-[#0B0B0D]/72 dark:via-52% dark:to-[#0B0B0D]" />
          <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#F6F4EF] via-[#F6F4EF]/95 to-transparent dark:from-[#0B0B0D] dark:via-[#0B0B0D]/95 dark:to-transparent" />
        </div>

        {/* Desktop Atmospheric Blurred Backdrop */}
        <div className="hidden lg:block absolute inset-0 pointer-events-none select-none">
          <SmartImage
            src={getThumbnailSrc(featured.cover)}
            alt=""
            darkFallback
            liquidGlass={false}
            loading="eager"
            className="w-full h-full object-cover opacity-20 dark:opacity-30 scale-105 blur-md"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#F6F4EF] via-[#F6F4EF]/88 to-[#F6F4EF]/48 dark:from-[#0B0B0D] dark:via-[#0B0B0D]/85 dark:to-[#0B0B0D]/40" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#F6F4EF] via-transparent to-[#F6F4EF]/40 dark:from-[#0B0B0D] dark:via-transparent dark:to-[#0B0B0D]/40" />
        </div>

        {/* Generous mobile pt-64/sm:pt-72 gives the top cover room to breathe before the metadata & title */}
        <div
          data-testid="cinema-hero-content"
          className="relative max-w-7xl mx-auto px-5 sm:px-8 pt-64 pb-10 sm:pt-72 sm:pb-14 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center"
        >
          <div className="lg:col-span-8">
            <div
              data-testid="cinema-hero-meta"
              className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs font-mono text-stone-700 dark:text-stone-300 mb-4"
            >
              <span className="text-[#A30000] dark:text-[#E04F4F] font-semibold">
                {kindLabel(featured.kind)}
              </span>
              {featured.year && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{featured.year}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{featured.genre}</span>
              {featured.rating && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-[#141414] dark:text-white font-semibold tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-[#C60000] text-[#C60000]" />
                    {featured.rating.toFixed(1)} / 5.0
                  </span>
                </>
              )}
              {featured.status === "watching" && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#141414] dark:text-stone-200 font-medium">
                    {t(($) => $.movies.watchingNow)}
                  </span>
                </>
              )}
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.5rem] font-medium tracking-tight text-[#141414] dark:text-white leading-[1.08]">
              {featured.title}
            </h1>

            <p className="mt-5 text-base sm:text-lg leading-relaxed text-stone-700 dark:text-stone-300 max-w-2xl">
              {featured.description}
            </p>

            {/* Primary Streaming Actions */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {trailerLink && (
                <a
                  href={trailerLink.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#141414] dark:bg-[#FFFFFF] text-white dark:text-[#141414] hover:bg-[#A30000] dark:hover:bg-stone-200 text-sm font-semibold transition-colors whitespace-nowrap shadow-xs"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{t(($) => $.movies.watchTrailer)}</span>
                </a>
              )}

              {linkedReview && (
                <button
                  type="button"
                  onClick={() => {
                    setReviewOpen(true);
                    trackPathVisit(`/reviews/${linkedReview.slug}`, {
                      category: "review",
                      title: linkedReview.title,
                    });
                  }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#C60000] hover:bg-[#A30000] text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>{t(($) => $.movies.readReview)}</span>
                </button>
              )}

              {watchLinks.map((link) => (
                <a
                  key={link.platform}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-lg border border-stone-300 dark:border-stone-700 bg-white/80 dark:bg-white/5 hover:border-[#141414] dark:hover:border-stone-400 text-xs font-medium text-[#141414] dark:text-stone-200 transition-colors whitespace-nowrap"
                >
                  <span>{formatPlatformLabel(link.platform, locale)}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              ))}
            </div>
          </div>

          {/* Right Poster Key Art (Desktop) */}
          <div className="hidden lg:flex lg:col-span-4 justify-end">
            <AnimatePresence mode="wait">
              <motion.div
                key={featured.id}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.22 }}
                className="w-60 aspect-[2/3] rounded-xl overflow-hidden border border-stone-300/80 dark:border-white/15 shadow-2xl bg-stone-900"
              >
                <SmartImage
                  src={getThumbnailSrc(featured.cover)}
                  alt={featured.title}
                  darkFallback
                  className="w-full h-full object-cover"
                  loading="eager"
                />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* Catalog Filter & Search Strip */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-stone-200 dark:border-stone-800/80">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#EAE6DE] dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl w-fit">
            {(
              [
                { id: "all", label: `${t(($) => $.movies.filterAll)} (${movies.length})` },
                { id: "movie", label: t(($) => $.movies.filterFilms) },
                { id: "series", label: t(($) => $.movies.filterSeries) },
                { id: "anime", label: t(($) => $.movies.filterAnime) },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setKindFilter(tab.id)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  kindFilter === tab.id
                    ? "bg-[#FFFFFF] dark:bg-white text-[#141414] shadow-xs"
                    : "text-stone-600 dark:text-stone-400 hover:text-[#141414] dark:hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <label htmlFor="cinema-search" className="sr-only">
              {t(($) => $.movies.searchLabel)}
            </label>
            <Search className="w-4 h-4 text-stone-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="cinema-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t(($) => $.movies.searchPlaceholder)}
              className="w-full pl-10 pr-8 py-2 text-sm bg-[#FFFFFF] dark:bg-stone-900 border border-stone-300 dark:border-stone-800 rounded-lg text-[#141414] dark:text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-[#141414] dark:focus:border-stone-500"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={t(($) => $.movies.clearSearch)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-500 dark:text-stone-400 hover:text-[#141414] dark:hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Curated Streaming Rows */}
      <div className="max-w-7xl mx-auto px-5 sm:px-8 mt-8 space-y-12">
        {rails.length === 0 ? (
          <div className="py-16 text-center border border-stone-200 dark:border-stone-800 rounded-2xl bg-white/70 dark:bg-stone-900/40">
            <p className="font-serif text-xl text-[#141414] dark:text-stone-200">
              {t(($) => $.movies.empty)}
            </p>
            <button
              type="button"
              onClick={() => {
                setKindFilter("all");
                setQuery("");
              }}
              className="mt-4 px-4 py-2 text-xs font-medium bg-[#141414] dark:bg-white text-white dark:text-[#141414] rounded-lg cursor-pointer"
            >
              {t(($) => $.movies.showAll)}
            </button>
          </div>
        ) : (
          rails.map((rail) => (
            <section key={rail.kind}>
              <div className="flex items-baseline justify-between mb-4">
                <h2 className="font-serif text-2xl font-medium text-[#141414] dark:text-white">
                  {rail.title}
                </h2>
                <span className="text-xs font-mono text-stone-500 tabular-nums">
                  {rail.items.length}{" "}
                  {rail.items.length === 1
                    ? locale === "pt"
                      ? "título"
                      : "title"
                    : t(($) => $.movies.titlesUnit)}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
                {rail.items.map((item) => {
                  const selected = item.id === featured.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`cinema-card-${item.id}`}
                      onClick={() => {
                        setFeaturedId(item.id);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      aria-pressed={selected}
                      className="group text-left flex flex-col cursor-pointer"
                    >
                      <div
                        className={`relative aspect-[2/3] rounded-xl overflow-hidden bg-stone-900 border transition-all duration-200 shadow-xs ${
                          selected
                            ? "border-[#C60000] ring-2 ring-[#C60000]/50 scale-[1.01]"
                            : "border-stone-200 dark:border-stone-800 group-hover:border-stone-400 dark:group-hover:border-stone-500 group-hover:-translate-y-1"
                        }`}
                      >
                        <SmartImage
                          src={getThumbnailSrc(item.cover)}
                          alt={item.title}
                          fallbackTitle={item.title}
                          darkFallback
                          loading="eager"
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                        />
                        <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/90 via-black/45 to-transparent">
                          <p className="text-[11px] font-mono text-stone-200 tabular-nums">
                            {item.year ? `${item.year} · ` : ""}
                            {item.rating ? `${item.rating.toFixed(1)} ★` : item.genre}
                          </p>
                        </div>
                      </div>
                      <h3
                        className={`mt-2.5 text-sm font-medium leading-snug line-clamp-1 transition-colors ${
                          selected
                            ? "text-[#A30000] dark:text-white"
                            : "text-[#141414] dark:text-stone-300 group-hover:text-[#A30000] dark:group-hover:text-white"
                        }`}
                      >
                        {item.title}
                      </h3>
                      <p className="text-xs text-stone-500 line-clamp-1 mt-0.5">{item.genre}</p>
                    </button>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </div>

      {/* Review Modal (e.g. Interestelar) */}
      <AnimatePresence>
        {reviewOpen && linkedReview && (
          <motion.dialog
            open
            aria-modal="true"
            aria-label={linkedReview.title}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 m-0 max-w-none max-h-none w-full h-full border-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 sm:p-8"
            onClick={() => setReviewOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="max-w-2xl w-full max-h-[85vh] overflow-y-auto rounded-2xl bg-[#FFFFFF] dark:bg-[#161618] border border-stone-200 dark:border-stone-700 p-6 sm:p-10 shadow-2xl text-[#141414] dark:text-stone-200"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-stone-200 dark:border-stone-800">
                <div>
                  <p className="text-xs font-mono text-[#A30000] dark:text-[#E04F4F]">
                    {t(($) => $.movies.reviewHeader)}
                  </p>
                  <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-medium text-[#141414] dark:text-white">
                    {linkedReview.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setReviewOpen(false)}
                  aria-label={t(($) => $.movies.closeReview)}
                  className="w-9 h-9 rounded-lg border border-stone-300 dark:border-stone-700 flex items-center justify-center text-stone-500 dark:text-stone-400 hover:text-[#141414] dark:hover:text-white cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="mt-6 max-w-none">
                <MdxRender
                  content={getReviewContent(linkedReview.slug, canonical)}
                  components={[mdxComponents]}
                />
              </div>
            </motion.div>
          </motion.dialog>
        )}
      </AnimatePresence>
    </div>
  );
}
