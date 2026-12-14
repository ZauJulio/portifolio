import { useEffect } from "react";
import { useTranslation } from "react-i18next";

import { MdxRender } from "@indago/hyper-down";
import { ArrowLeft, Calendar, Eye, MessageSquare, Star } from "lucide-react";
import { useData } from "vike-react/useData";

import { RelatedContent } from "@/components/content/RelatedContent";
import { ShareButton } from "@/components/content/ShareButton";
import { SmartImage } from "@/components/design/SmartImage";
import {
  AnimatedHeroFallback,
  type HeroFallbackVariant,
} from "@/components/ilustrations/AnimatedHeroFallback";
import { mdxComponents } from "@/components/mdx/mdx-components";
import { Link } from "@/components/navigation/Link";
import { useReadingState } from "@/hooks/use-reading-state";
import { useLocale } from "@/i18n";
import { formatVisitCount, usePathCount } from "@/utils/editorialAnalytics";

import { getReviewContent } from "../data";
import { SubjectCard } from "./components/SubjectCard";

import "highlight.js/styles/github-dark.css";
import "katex/dist/katex.min.css";

import type { Data } from "./+data";

function resolveHeroVariant(type?: string): HeroFallbackVariant {
  if (type === "game") return "game";
  if (type === "book") return "book";
  if (type === "movie") return "movie";
  if (type === "music") return "music";
  return "review";
}

export default function ReviewPage() {
  const { locale, displayLocale } = useLocale();
  const { t } = useTranslation();

  const review = useData<Data>();
  const { markRead } = useReadingState();
  const reviewViews = usePathCount(
    review?.slug ? `/reviews/${review.slug}` : "/reviews",
    Boolean(review?.slug),
    "review",
  );

  useEffect(() => {
    if (review?.slug) markRead("review", review.slug);
  }, [markRead, review?.slug]);

  if (!review) {
    return (
      <div className="min-h-screen bg-[#F6F4EF] dark:bg-[#0D0D0E] text-[#141414] dark:text-stone-100 font-sans flex items-center justify-center px-6">
        <div className="text-center max-w-md">
          <MessageSquare className="w-12 h-12 text-stone-400 dark:text-stone-600 mx-auto mb-4" />
          <h1 className="font-serif text-2xl font-medium mb-2">{t(($) => $.reviews.notFound)}</h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 mb-6">
            {t(($) => $.reviews.notFoundDesc)}
          </p>
          <Link
            to="/reviews"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#A30000] dark:text-[#F87171] hover:underline no-underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t(($) => $.reviews.backToList)}</span>
          </Link>
        </div>
      </div>
    );
  }

  const Content = getReviewContent(review.slug, review.locale);
  const typeLabel =
    review.type === "game"
      ? t(($) => $.reviews.type.game)
      : review.type === "book"
        ? t(($) => $.reviews.type.book)
        : review.type === "movie"
          ? t(($) => $.reviews.type.movie)
          : review.type === "music"
            ? t(($) => $.reviews.type.music)
            : t(($) => $.reviews.type.other);

  const subjectRating =
    review.subject && review.subject.kind !== "music" ? review.subject.item.rating : undefined;

  return (
    <div className="min-h-screen bg-[#F6F4EF] dark:bg-[#0D0D0E] text-[#141414] dark:text-stone-100 font-sans transition-colors duration-200 pb-20">
      <div className="max-w-4xl mx-auto px-5 sm:px-8 pt-8 sm:pt-12">
        {/* Clean Back Bar + Share */}
        <div className="flex items-center justify-between gap-4 pb-6 border-b border-stone-200 dark:border-stone-800/80">
          <Link
            to="/reviews"
            className="inline-flex items-center gap-2 text-xs font-mono text-stone-600 dark:text-stone-400 hover:text-[#A30000] dark:hover:text-[#F87171] transition-colors no-underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t(($) => $.reviews.backToList)}</span>
          </Link>

          <ShareButton title={`Zaú Júlio | ${review.title}`} description={review.description} />
        </div>

        {/* Review Monograph Header */}
        <header className="mt-8">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs font-mono text-stone-500 dark:text-stone-400">
            <span className="text-[#A30000] dark:text-[#F87171] font-semibold uppercase tracking-wider">
              {typeLabel}
            </span>
            {typeof subjectRating === "number" && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#141414] dark:text-white font-semibold tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-[#C60000] text-[#C60000]" />
                  {subjectRating.toFixed(1)} / 5.0
                </span>
              </>
            )}
            {review.date && (
              <>
                <span aria-hidden="true">·</span>
                <span
                  className="inline-flex items-center gap-1.5 tabular-nums"
                  suppressHydrationWarning
                >
                  <Calendar className="w-3.5 h-3.5" />
                  {new Date(review.date).toLocaleDateString(displayLocale, {
                    timeZone: "UTC",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span
              data-testid="review-view-count"
              className="inline-flex items-center gap-1.5 tabular-nums"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{formatVisitCount(reviewViews, locale)}</span>
            </span>
          </div>

          <h1 className="mt-4 font-serif text-3xl sm:text-5xl font-medium tracking-tight text-[#141414] dark:text-white leading-[1.08]">
            {review.title}
          </h1>

          {review.description && (
            <p className="mt-4 text-base sm:text-lg text-stone-600 dark:text-stone-400 leading-relaxed max-w-3xl">
              {review.description}
            </p>
          )}
        </header>

        {/* Cover or Bespoke Animated Editorial Hero Visual */}
        <div className="mt-8">
          {review.cover ? (
            <div className="aspect-[16/9] max-h-[420px] w-full rounded-2xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-stone-900 shadow-xs">
              <SmartImage
                src={review.cover}
                alt={review.title}
                fallbackTitle={review.title}
                darkFallback
                loading="eager"
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <AnimatedHeroFallback
              variant={resolveHeroVariant(review.type)}
              title={review.title}
              kicker={`${typeLabel.toUpperCase()} · ${t(($) => $.reviews.title).toUpperCase()}`}
              className="aspect-[16/9] max-h-[380px] w-full"
            />
          )}
        </div>

        {/* Linked Subject Card */}
        {review.subject && (
          <div className="mt-8">
            <SubjectCard subject={review.subject} />
          </div>
        )}

        {/* Review Body */}
        <article className="mt-10 rounded-2xl bg-[#FFFFFF] dark:bg-[#131316] border border-stone-200 dark:border-stone-800/90 px-6 sm:px-10 py-8 sm:py-12 shadow-xs dark:shadow-none">
          <div className="prose dark:prose-invert max-w-none">
            <MdxRender
              content={Content}
              components={[mdxComponents]}
              fallback={
                <div className="animate-pulse space-y-4 my-8 opacity-45">
                  <div className="h-4 bg-stone-300/45 dark:bg-stone-700/40 rounded w-3/4" />
                  <div className="h-4 bg-stone-300/45 dark:bg-stone-700/40 rounded w-full" />
                  <div className="h-4 bg-stone-300/45 dark:bg-stone-700/40 rounded w-5/6" />
                </div>
              }
              empty={
                <div className="text-stone-500 dark:text-stone-400">
                  {t(($) => $.reviews.contentNotFound)}
                </div>
              }
            />
          </div>

          {review.tags && review.tags.length > 0 && (
            <div className="mt-12 pt-6 border-t border-stone-200 dark:border-stone-800 flex flex-wrap gap-2">
              {review.tags.map((tag) => (
                <Link
                  key={tag}
                  to={`/reviews?tag=${encodeURIComponent(tag)}`}
                  className="text-xs font-mono px-3 py-1 rounded-full bg-stone-100 dark:bg-stone-900 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-800 hover:border-[#A30000] dark:hover:border-stone-600 transition-colors no-underline"
                >
                  #{tag}
                </Link>
              ))}
            </div>
          )}
        </article>

        {/* Related Reviews */}
        {review.related && review.related.length > 0 && (
          <div className="mt-14">
            <RelatedContent
              title={t(($) => $.reviews.relatedTitle)}
              basePath="reviews"
              items={review.related}
            />
          </div>
        )}
      </div>
    </div>
  );
}
