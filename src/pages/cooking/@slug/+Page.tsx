import { useEffect } from "react";
import { useTranslation } from "react-i18next";

import { MdxRender } from "@indago/hyper-down";
import {
  ArrowLeftIcon,
  CalendarIcon,
  ClockIcon,
  CookingPotIcon,
  EyeIcon,
  UsersIcon,
} from "lucide-react";
import { useData } from "vike-react/useData";

import { RelatedContent } from "@/components/content/RelatedContent";
import { ShareButton } from "@/components/content/ShareButton";
import { SmartImage } from "@/components/design/SmartImage";
import { AnimatedHeroFallback } from "@/components/ilustrations/AnimatedHeroFallback";
import { mdxComponents } from "@/components/mdx/mdx-components";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { Link } from "@/components/navigation/Link";
import { useReadingState } from "@/hooks/use-reading-state";
import { useLocale } from "@/i18n";
import { formatVisitCount, usePathCount } from "@/utils/editorialAnalytics";

import { getRecipeContent } from "../data";

// Code/math styling is only needed where MDX bodies render — importing it here
// (not in +Layout) keeps both stylesheets off every other page's critical path.
import "highlight.js/styles/github-dark.css";
import "katex/dist/katex.min.css";

import type { Data } from "./+data";

export default function RecipePage() {
  const { locale, displayLocale } = useLocale();
  const { t } = useTranslation();

  const recipe = useData<Data>();
  const { markRead } = useReadingState();
  const recipeViews = usePathCount(
    recipe?.slug ? `/cooking/${recipe.slug}` : "/cooking",
    Boolean(recipe?.slug),
    "recipe",
  );

  // Mark the recipe read once opened (dims its card in the listing).
  useEffect(() => {
    if (recipe?.slug) markRead("recipe", recipe.slug);
  }, [markRead, recipe?.slug]);

  if (!recipe) {
    return (
      <div className="min-h-screen bg-[#F6F4EF] dark:bg-[#0D0D0E] text-[#141414] dark:text-stone-100 font-sans flex items-center justify-center px-6 transition-colors">
        <div className="text-center max-w-md">
          <CookingPotIcon className="size-12 text-stone-400 dark:text-stone-600 mx-auto mb-4" />
          <h1 className="font-serif text-2xl font-medium mb-2">{t(($) => $.cooking.notFound)}</h1>
          <p className="text-stone-600 dark:text-stone-400 mb-6">
            {t(($) => $.cooking.notFoundDesc)}
          </p>
          <Link
            to="/cooking"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#A30000] dark:text-[#F87171] hover:underline no-underline"
          >
            <ArrowLeftIcon className="size-4" />
            <span>{t(($) => $.cooking.title)}</span>
          </Link>
        </div>
      </div>
    );
  }

  const Content = getRecipeContent(recipe.slug, recipe.locale);

  return (
    <div className="min-h-screen bg-[#EFECE6] dark:bg-[#0D0D0F] text-[#141414] dark:text-stone-100 font-sans transition-colors">
      {/* Editorial Back & Breadcrumb Bar */}
      <div className="max-w-4xl mx-auto px-5 sm:px-8 pt-8 pb-2 flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/cooking"
          className="inline-flex items-center gap-2 text-sm text-stone-600 dark:text-stone-400 hover:text-[#A30000] dark:hover:text-[#F87171] transition-colors no-underline"
        >
          <ArrowLeftIcon className="size-4" />
          <span>{t(($) => $.cooking.title)}</span>
        </Link>

        <Breadcrumbs
          items={[
            { label: t(($) => $.common.home), href: "/" },
            { label: t(($) => $.cooking.title), href: "/cooking" },
            { label: recipe.title },
          ]}
        />
      </div>

      {/* Cover Hero — animated editorial fallback when no cover photo is set */}
      <div className="max-w-4xl mx-auto px-5 sm:px-8 mt-4">
        {recipe.cover ? (
          <div className="w-full aspect-[16/9] max-h-[26rem] rounded-2xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-stone-200 dark:bg-stone-900">
            <SmartImage
              src={recipe.cover}
              alt={recipe.title}
              className="w-full h-full object-cover"
              loading="eager"
            />
          </div>
        ) : (
          <AnimatedHeroFallback
            variant="recipe"
            kicker={recipe.cuisine || t(($) => $.cooking.title)}
            title={recipe.title}
            className="h-64 sm:h-80"
          />
        )}
      </div>

      {/* Recipe Body */}
      <article className="max-w-4xl mx-auto my-6 px-6 sm:px-10 py-10 sm:py-12 bg-white dark:bg-[#141416] border border-stone-200 dark:border-stone-800 rounded-2xl shadow-xs">
        {/* Meta Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            {recipe.cuisine && (
              <Link
                to={`${import.meta.env.BASE_URL}cooking?cuisine=${encodeURIComponent(recipe.cuisine)}`}
                className="text-xs px-2.5 py-0.5 rounded-full bg-red-500/10 text-[#A30000] dark:text-red-400 border border-red-500/20 hover:bg-red-500/20 transition-colors no-underline"
              >
                {recipe.cuisine}
              </Link>
            )}
            {recipe.mealType && (
              <Link
                to={`${import.meta.env.BASE_URL}cooking?mealType=${encodeURIComponent(recipe.mealType)}`}
                className="text-xs px-2.5 py-0.5 rounded-full bg-purple-500/10 text-purple-700 dark:text-purple-400 border border-purple-500/20 hover:bg-purple-500/20 transition-colors no-underline"
              >
                {recipe.mealType}
              </Link>
            )}
            {recipe.courseType && (
              <Link
                to={`${import.meta.env.BASE_URL}cooking?courseType=${encodeURIComponent(recipe.courseType)}`}
                className="text-xs px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20 hover:bg-blue-500/20 transition-colors no-underline"
              >
                {recipe.courseType}
              </Link>
            )}
            {recipe.difficulty && (
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-800 dark:text-amber-400 border border-amber-500/20">
                {recipe.difficulty}
              </span>
            )}
          </div>

          <div className="flex items-start justify-between gap-4">
            <h1 className="font-serif text-3xl md:text-4xl font-medium text-[#141414] dark:text-white mb-4">
              {recipe.title}
            </h1>
            <ShareButton title={`Zau Julio | ${recipe.title}`} description={recipe.description} />
          </div>

          <p className="text-lg text-stone-600 dark:text-stone-400 leading-relaxed mb-6">
            {recipe.description}
          </p>

          {/* Recipe info bar */}
          <div className="flex flex-wrap items-center gap-6 text-sm text-stone-500 dark:text-stone-400 pb-6 border-b border-stone-200 dark:border-stone-800">
            {recipe.date && (
              <span className="inline-flex items-center gap-1.5" suppressHydrationWarning>
                <CalendarIcon className="size-4" />
                {new Date(recipe.date).toLocaleDateString(displayLocale, {
                  timeZone: "UTC",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </span>
            )}
            {recipe.prepTime && (
              <span className="inline-flex items-center gap-1.5">
                <ClockIcon className="size-4" />
                {t(($) => $.cooking.prepTime)}: {recipe.prepTime}
              </span>
            )}
            {recipe.cookTime && (
              <span className="inline-flex items-center gap-1.5">
                <ClockIcon className="size-4" />
                {t(($) => $.cooking.cookTime)}: {recipe.cookTime}
              </span>
            )}
            {recipe.servings && (
              <span className="inline-flex items-center gap-1.5">
                <UsersIcon className="size-4" />
                {recipe.servings} {t(($) => $.cooking.servings).toLowerCase()}
              </span>
            )}
            <span
              data-testid="recipe-view-count"
              className="inline-flex items-center gap-1.5 tabular-nums"
            >
              <EyeIcon className="size-4" />
              <span>{formatVisitCount(recipeViews, locale)}</span>
            </span>
          </div>
        </div>

        {/* MDX Body */}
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
                {t(($) => $.cooking.contentNotFound) || "Content not available"}
              </div>
            }
          />
        </div>

        {/* Tags */}
        {recipe.tags && recipe.tags.length > 0 && (
          <div className="mt-12 pt-6 border-t border-stone-200 dark:border-stone-800">
            <div className="flex flex-wrap gap-2">
              {recipe.tags.map((tag) => (
                <Link
                  key={tag}
                  to={`${import.meta.env.BASE_URL}cooking`}
                  className="text-xs px-3 py-1 rounded-full bg-stone-100 dark:bg-stone-900 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-800 hover:border-[#A30000] dark:hover:border-stone-600 transition-colors no-underline"
                >
                  {tag}
                </Link>
              ))}
            </div>
          </div>
        )}
      </article>

      {/* Suggested content */}
      <div className="max-w-4xl mx-auto px-5 sm:px-8 pb-16">
        <RelatedContent
          title={t(($) => $.cooking.relatedTitle)}
          basePath="cooking"
          items={recipe.related}
        />
      </div>
    </div>
  );
}
