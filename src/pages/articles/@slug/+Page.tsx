import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { MdxRender } from "@indago/hyper-down";
import { ArrowLeft, Calendar, Clock, Eye, FileText } from "lucide-react";
import { useData } from "vike-react/useData";

import { RelatedContent } from "@/components/content/RelatedContent";
import { ShareButton } from "@/components/content/ShareButton";
import { AnimatedHeroFallback } from "@/components/ilustrations/AnimatedHeroFallback";
import { mdxComponents } from "@/components/mdx/mdx-components";
import { ZoomableImage } from "@/components/mdx/ZoomableImage";
import { ArticleToc } from "@/components/navigation/ArticleToc";
import { Link } from "@/components/navigation/Link";
import { SeriesNav } from "@/components/navigation/SeriesNav";
import { useHashScroll } from "@/hooks/use-hash-scroll";
import { useReadingState } from "@/hooks/use-reading-state";
import { useLocale } from "@/i18n";
import { formatVisitCount, usePathCount } from "@/utils/editorialAnalytics";

import { getArticleContent } from "../data";

import "highlight.js/styles/github-dark.css";
import "katex/dist/katex.min.css";

import type { Data } from "./+data";

export default function ArticlePage() {
  const { locale, displayLocale } = useLocale();
  const { t } = useTranslation();
  const articleRef = useRef<HTMLElement>(null);
  const [readProgress, setReadProgress] = useState(0);

  const article = useData<Data>();
  const { markRead } = useReadingState();
  const articleViews = usePathCount(
    article?.slug ? `/articles/${article.slug}` : "/articles",
    Boolean(article?.slug),
    "article",
  );

  useHashScroll();

  useEffect(() => {
    if (article?.slug) markRead("article", article.slug);
  }, [markRead, article?.slug]);

  useEffect(() => {
    const onScroll = () => {
      const el = articleRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = Math.max(1, el.offsetHeight - window.innerHeight * 0.65);
      const progressed = Math.min(total, Math.max(0, -rect.top + 80));
      setReadProgress(Math.round((progressed / total) * 100));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!article) {
    return (
      <div className="min-h-screen bg-[#F6F4EF] dark:bg-[#0D0D0E] text-[#141414] dark:text-stone-100 font-sans flex items-center justify-center px-6">
        <div className="text-center max-w-md">
          <FileText className="w-12 h-12 text-stone-400 dark:text-stone-600 mx-auto mb-4" />
          <h1 className="font-serif text-2xl font-medium mb-2">{t(($) => $.articles.notFound)}</h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 mb-6">
            {t(($) => $.articles.notFoundDesc)}
          </p>
          <Link
            to="/articles"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#A30000] dark:text-[#F87171] hover:underline no-underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t(($) => $.articles.backToList)}</span>
          </Link>
        </div>
      </div>
    );
  }

  const Content = getArticleContent(article.slug, article.locale);
  const sections = article.sections ?? [];
  const hasSidebar = sections.length > 0;
  const primaryTag = article.tags?.[0];

  return (
    <div className="min-h-screen bg-[#F6F4EF] dark:bg-[#0D0D0E] text-[#141414] dark:text-stone-100 font-sans transition-colors duration-200 pb-20">
      {/* Hairline Editorial Reading Progress Bar (below global sticky header) */}
      <div
        aria-hidden="true"
        className="fixed top-14 inset-x-0 z-40 h-[2px] bg-transparent pointer-events-none"
      >
        <div
          className="h-full bg-[#C60000] transition-[width] duration-150 ease-out"
          style={{ width: `${readProgress}%` }}
        />
      </div>

      {/* Editorial Reader Header & Hero */}
      <div className="max-w-4xl mx-auto px-5 sm:px-8 pt-8 sm:pt-12">
        <div className="flex items-center justify-between gap-4 pb-6 border-b border-stone-200 dark:border-stone-800/80">
          <Link
            to="/articles"
            className="inline-flex items-center gap-2 text-xs font-mono text-stone-600 dark:text-stone-400 hover:text-[#A30000] dark:hover:text-[#F87171] transition-colors no-underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t(($) => $.articles.backToList)}</span>
          </Link>

          <ShareButton title={`Zaú Júlio | ${article.title}`} description={article.description} />
        </div>

        {/* Masthead Title & Metadata */}
        <header className="mt-8">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-stone-500 dark:text-stone-400">
            {primaryTag && (
              <>
                <span className="text-[#A30000] dark:text-[#F87171] font-semibold uppercase tracking-wider">
                  {primaryTag}
                </span>
                <span aria-hidden="true">·</span>
              </>
            )}
            {article.date && (
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="w-3.5 h-3.5" />
                {new Date(article.date).toLocaleDateString(displayLocale, {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </span>
            )}
            {article.readingTime && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Clock className="w-3.5 h-3.5" />
                  {article.readingTime}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span
              data-testid="article-view-count"
              className="inline-flex items-center gap-1.5 tabular-nums"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{formatVisitCount(articleViews, locale)}</span>
            </span>
          </div>

          <h1 className="mt-4 font-serif text-3xl sm:text-5xl font-medium tracking-tight text-[#141414] dark:text-white leading-[1.08]">
            {article.title}
          </h1>

          {article.description && (
            <p className="mt-4 text-base sm:text-lg text-stone-600 dark:text-stone-400 leading-relaxed max-w-3xl">
              {article.description}
            </p>
          )}
        </header>

        {/* Cover Photograph (Zoomable) or Animated Editorial Fallback */}
        <div className="mt-8">
          {article.cover ? (
            <figure className="m-0">
              <div className="aspect-[16/9] max-h-[440px] w-full rounded-2xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-stone-900 shadow-xs">
                <ZoomableImage
                  src={article.cover}
                  alt={article.title}
                  caption={`${article.title} — ${t(($) => $.articles.imageSourceAuthor)}`}
                  fill
                  loading="eager"
                />
              </div>
              <figcaption
                data-testid="article-cover-caption"
                className="mt-2.5 text-center text-xs font-serif italic text-stone-500 dark:text-stone-400"
              >
                {article.title} — {t(($) => $.articles.imageSourceAuthor)}
              </figcaption>
            </figure>
          ) : (
            <AnimatedHeroFallback
              variant="article"
              title={article.title}
              kicker={primaryTag ? `${primaryTag.toUpperCase()} · ARTICLE` : undefined}
            />
          )}
        </div>
      </div>

      {/* Article Body + Editorial Table of Contents */}
      <div
        className={`relative mx-auto mt-10 px-5 sm:px-8 ${
          hasSidebar ? "max-w-6xl lg:flex lg:items-start lg:gap-10" : "max-w-4xl"
        }`}
      >
        {hasSidebar && (
          <ArticleToc sections={sections} articleSlug={article.slug} readProgress={readProgress} />
        )}

        <div className="min-w-0 flex-1">
          <article
            ref={articleRef}
            className="rounded-2xl border border-stone-200/90 dark:border-stone-800 bg-[#FFFFFF] dark:bg-[#141416] px-6 sm:px-10 md:px-12 py-8 sm:py-12 shadow-xs dark:shadow-none"
          >
            <div className="article-prose" lang={article.locale.startsWith("pt") ? "pt-BR" : "en"}>
              <MdxRender
                content={Content}
                components={[mdxComponents]}
                fallback={
                  <div className="animate-pulse space-y-4 my-6 opacity-45">
                    <div className="h-4 bg-stone-300/45 dark:bg-stone-700/40 rounded w-3/4" />
                    <div className="h-4 bg-stone-300/45 dark:bg-stone-700/40 rounded w-full" />
                    <div className="h-4 bg-stone-300/45 dark:bg-stone-700/40 rounded w-5/6" />
                  </div>
                }
                empty={
                  <div className="text-stone-500 dark:text-stone-400">
                    {t(($) => $.articles.contentNotFound) || "Content not available"}
                  </div>
                }
              />
            </div>

            {article.tags && article.tags.length > 0 && (
              <div className="mt-12 pt-6 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center gap-2">
                {article.tags.map((tag) => (
                  <Link
                    key={tag}
                    to={`/articles?tag=${encodeURIComponent(tag)}`}
                    className="text-xs font-mono px-2.5 py-1 rounded-md border border-stone-200 dark:border-stone-800 bg-[#F6F4EF] dark:bg-[#1B1B1F] text-stone-700 dark:text-stone-300 hover:border-[#C60000] hover:text-[#A30000] dark:hover:text-[#F87171] transition-colors no-underline"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            )}
          </article>

          <SeriesNav
            basePath="articles"
            prev={article.prevMeta}
            next={article.nextMeta}
            prevLabel={t(($) => $.articles.seriesPrevious)}
            nextLabel={t(($) => $.articles.seriesNext)}
          />

          <RelatedContent
            title={t(($) => $.articles.relatedTitle)}
            basePath="articles"
            items={article.related}
          />
        </div>
      </div>
    </div>
  );
}
