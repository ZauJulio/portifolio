import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

import { MdxRender } from "@indago/hyper-down";
import {
  ArrowLeftIcon,
  CalendarIcon,
  ClockIcon,
  ExternalLinkIcon,
  GitBranchIcon,
  NewspaperIcon,
} from "lucide-react";
import { useData } from "vike-react/useData";

import { ArticleSearch } from "@/components/content/ArticleSearch";
import { CoverImage } from "@/components/content/CoverImage";
import { RelatedContent } from "@/components/content/RelatedContent";
import { ShareButton } from "@/components/content/ShareButton";
import { mdxComponents } from "@/components/mdx/mdx-components";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { Link } from "@/components/navigation/Link";
import { PageHeader } from "@/components/navigation/PageHeader";
import { PageMinimap } from "@/components/navigation/PageMinimap";
import { SeriesNav } from "@/components/navigation/SeriesNav";
import { TutorialSidebar } from "@/components/navigation/TutorialSidebar";
import { useHashScroll } from "@/hooks/use-hash-scroll";
import { useReadingState } from "@/hooks/use-reading-state";
import { useLocale } from "@/i18n";

import { getArticleContent } from "../data";

// Code/math styling is only needed where MDX bodies render — importing it here
// (not in +Layout) keeps both stylesheets off every other page's critical path.
import "highlight.js/styles/github-dark.css";
import "katex/dist/katex.min.css";

import type { Data } from "./+data";
import type { TFunction } from "i18next";

export default function ArticlePage() {
  const { displayLocale } = useLocale();
  const { t } = useTranslation();

  const articleRef = useRef<HTMLElement>(null);

  useHashScroll();

  const article = useData<Data>();
  const { markRead } = useReadingState();

  // Mark the article read once it is opened (dims its card in the listing).
  useEffect(() => {
    if (article?.slug) markRead("article", article.slug);
  }, [markRead, article?.slug]);

  if (!article) return <ArticleNotFound t={t} />;

  const readTime = article.readingTime;
  const Content = getArticleContent(article.slug, article.locale);

  // Tutorials get a section sidebar (needs the composed `sections` tree).
  const isTutorial = Boolean(article.tags?.includes("tutorial") && article.sections?.length);

  return (
    <div className="min-h-screen bg-[#F9F8F6] dark:bg-[#0D0D0E] text-[#141414] dark:text-stone-100 font-sans transition-colors">
      {/* Header — the article search lives in the top bar (all articles). */}
      <PageHeader
        backToUrl={`${import.meta.env.BASE_URL}articles`}
        centerElement={<ArticleSearch currentSlug={article.slug} locale={article.locale} />}
      />

      {/* Breadcrumbs */}
      <div className="max-w-4xl mx-auto px-6">
        <Breadcrumbs
          items={[
            { label: t(($) => $.common.home), href: "/" },
            { label: t(($) => $.articles.title), href: "/articles" },
            { label: article.title },
          ]}
        />
      </div>

      {/* Cover Image — real covers are zoomable; otherwise a branded fallback. */}
      {article.cover ? (
        <CoverImage src={article.cover} alt={article.title} />
      ) : (
        <div className="w-full max-h-100 overflow-hidden rounded-xl bg-stone-900/40">
          <img
            src={`${import.meta.env.BASE_URL}covers/article-fallback.svg`}
            alt=""
            aria-hidden="true"
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* Content region (begins below the cover). Tutorials get the section
          sidebar as a sticky left column; other articles get the right minimap. */}
      <div
        className={`py-4 ${
          isTutorial ? "max-w-6xl mx-auto px-2 lg:flex lg:items-start lg:gap-8" : undefined
        }`}
      >
        {isTutorial ? (
          <TutorialSidebar sections={article.sections ?? []} />
        ) : (
          <PageMinimap contentRef={articleRef} />
        )}

        <div className={isTutorial ? "min-w-0 flex-1" : undefined}>
          {/* Article Content */}
          <article
            ref={articleRef}
            className={`bg-white dark:bg-[#131315] border border-stone-200 dark:border-stone-800/80 rounded-2xl ${isTutorial ? "py-12 px-6" : "max-w-4xl mx-auto px-6 sm:px-10 py-12"} [&_:where(h1,h2,h3,h4,h5,h6)]:scroll-mt-24 shadow-xs`}
          >
            {/* Meta Header */}
            <div className="mb-8">
              <div className="flex items-start justify-between gap-4">
                <h1 className="font-serif text-3xl md:text-4xl font-medium tracking-tight text-[#141414] dark:text-stone-100 mb-4">
                  {article.title}
                </h1>
                <ShareButton
                  title={`Zau Julio | ${article.title}`}
                  description={article.description}
                />
              </div>

              <p className="text-lg text-stone-600 dark:text-stone-400 leading-relaxed mb-6">
                {article.description}
              </p>

              <div className="flex flex-wrap items-center gap-6 text-sm text-stone-500 dark:text-stone-400 pb-6 border-b border-stone-200 dark:border-stone-800">
                {article.author && (
                  <span>
                    by <strong className="text-[#141414] dark:text-white">{article.author}</strong>
                  </span>
                )}
                {article.date && (
                  <span className="inline-flex items-center gap-1.5" suppressHydrationWarning>
                    <CalendarIcon className="size-4" />
                    {new Date(article.date).toLocaleDateString(displayLocale, {
                      timeZone: "UTC",
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <ClockIcon className="size-4" />
                  {readTime}
                </span>
                {article.canonical && (
                  <a
                    href={article.canonical}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#A30000] dark:text-[#E04F4F] hover:underline transition-colors no-underline"
                  >
                    <ExternalLinkIcon className="size-4" />
                    {t(($) => $.articles.originallyPublished)}
                  </a>
                )}
              </div>
            </div>

            {/* Repository banner */}
            {article.repo && (
              <a
                href={article.repo}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 mb-8 px-4 py-3 rounded-xl border border-[#C60000]/25 bg-[#C60000]/5 hover:bg-[#C60000]/10 transition-colors no-underline group"
              >
                <GitBranchIcon className="size-5 text-[#A30000] dark:text-[#E04F4F] shrink-0" />
                <span className="flex-1 text-sm text-stone-700 dark:text-stone-300">
                  {t(($) => $.articles.viewSourceCode)}
                </span>
                <span className="text-xs font-medium text-[#A30000] dark:text-[#E04F4F] transition-colors flex items-center gap-1">
                  {t(($) => $.articles.viewRepo)}
                  <ExternalLinkIcon className="size-3.5" />
                </span>
              </a>
            )}

            {/* MDX Body */}
            <div className="prose dark:prose-invert prose-ul:list-disc prose-ol:list-decimal prose-li:marker:text-[#C60000] max-w-none">
              <MdxRender
                content={Content}
                components={[mdxComponents]}
                fallback={<ContentSkeleton />}
                empty={
                  <div className="text-stone-400">
                    {t(($) => $.articles.contentNotFound) || "Content not available"}
                  </div>
                }
              />
            </div>

            {/* Tags */}
            {article.tags && article.tags.length > 0 && (
              <div className="mt-12 pt-6 border-t border-gray-800">
                <div className="flex flex-wrap gap-2">
                  {article.tags.map((tag) => (
                    <Link
                      key={tag}
                      to={`${import.meta.env.BASE_URL}articles?tag=${encodeURIComponent(tag)}`}
                      className="text-xs px-3 py-1 rounded-full bg-brand-500/10 text-brand-400 border border-brand-500/20 hover:bg-brand-500/20 transition-colors no-underline"
                    >
                      {tag}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </article>

          {/* Series pager + suggested content — kept outside <article> so the
            PageMinimap mirror (a clone of the article element) never duplicates them. */}
          <div
            className={`flex flex-col gap-y-8 mt-8 ${isTutorial ? "" : "max-w-4xl mx-auto px-6"} pb-16`}
          >
            <SeriesNav
              basePath="articles"
              prev={
                article.prevMeta
                  ? {
                      slug: article.prevMeta.slug,
                      title: article.prevMeta.title,
                      cover: article.prevMeta.cover,
                    }
                  : undefined
              }
              next={
                article.nextMeta
                  ? {
                      slug: article.nextMeta.slug,
                      title: article.nextMeta.title,
                      cover: article.nextMeta.cover,
                    }
                  : undefined
              }
              prevLabel={t(($) => $.articles.seriesPrevious)}
              nextLabel={t(($) => $.articles.seriesNext)}
            />

            {article.related.length > 0 && <div className="border-t border-gray-800 w-full" />}

            <RelatedContent
              title={t(($) => $.articles.relatedTitle)}
              basePath="articles"
              items={article.related}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

const ContentSkeleton = () => (
  <div className="animate-pulse space-y-4 my-8">
    <div className="h-4 bg-gray-800 rounded w-3/4" />
    <div className="h-4 bg-gray-800 rounded w-full" />
    <div className="h-4 bg-gray-800 rounded w-5/6" />
  </div>
);

const ArticleNotFound = ({ t }: { t: TFunction }) => (
  <div className="min-h-screen bg-black text-white font-sans flex items-center justify-center">
    <div className="text-center">
      <NewspaperIcon className="size-12 text-gray-600 mx-auto mb-4" />
      <h1 className="text-2xl font-bold mb-2">{t(($) => $.articles.notFound)}</h1>
      <p className="text-gray-400 mb-6">{t(($) => $.articles.notFoundDesc)}</p>

      <Link
        to={`${import.meta.env.BASE_URL}articles`}
        className="inline-flex items-center gap-2 text-brand-300 hover:text-brand-500 transition-colors no-underline"
      >
        <ArrowLeftIcon className="size-4" />
      </Link>
    </div>
  </div>
);
