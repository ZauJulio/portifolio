import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { Check, Clock, Flame, Loader2, Search, Sparkles, Utensils, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { SmartImage } from "@/components/design/SmartImage";
import { HandwrittenInk, HandwrittenReveal } from "@/components/ilustrations/HandwrittenInk";
import { renderInlineMarkdown } from "@/components/mdx/InlineMarkdown";
import { useHyperdownSearch } from "@/hooks/use-hyperdown-search";
import type { Locale } from "@/i18n";
import { formatVisitCount, trackPathVisit, usePathCount } from "@/utils/editorialAnalytics";
import { preloadImages } from "@/utils/imagePreloader";
import {
  formatComandaNumber,
  getRecipeHandwritingCadence,
  nextComandaStatus,
  normalizeMealStation,
  parseRecipeMarkdown,
  scaleIngredientLine,
  type ComandaStatus,
  type MealStation,
} from "@/utils/recipeKitchen";
import { getThumbnailSrc } from "@/utils/thumbnailUrl";

import type { RecipeMeta } from "@indago/hyper-down";

interface CookingPageProps {
  locale: Locale;
  recipes: RecipeMeta[];
  initialFilteredRecipes?: RecipeMeta[];
  recipeBodies?: Record<string, string>;
  initialSearchQuery?: string;
}

const RECIPE_COVERS: Record<string, string> = {
  "bechamel-sauce": "/recipes/bechamel-sauce.webp",
  "chicken-catupiry-pancakes": "/recipes/chicken-catupiry-pancakes.webp",
  "chocolate-flan-cake": "/recipes/chocolate-flan-cake.webp",
  "slow-fermentation-pizza": "/recipes/slow-fermentation-pizza.webp",
};

function resolveRecipeCover(slug: string, rawCover?: string | null): string {
  if (rawCover) return rawCover;
  return RECIPE_COVERS[slug] ?? "/covers/recipe-fallback.svg";
}

const DETACHED_RECIPES_KEY = "zau-detached-recipes-v1";
const COOKING_STATUSES_KEY = "zau-cooking-statuses-v1";

const DEFAULT_STATUSES: Record<string, ComandaStatus> = {
  "bechamel-sauce": "pronto",
  "chicken-catupiry-pancakes": "em-preparo",
  "chocolate-flan-cake": "aguardando",
  "slow-fermentation-pizza": "em-preparo",
};

function loadCookingStatuses(): Record<string, ComandaStatus> {
  if (typeof window === "undefined") return { ...DEFAULT_STATUSES };
  try {
    const raw = window.localStorage.getItem(COOKING_STATUSES_KEY);
    if (!raw) return { ...DEFAULT_STATUSES };
    const parsed = JSON.parse(raw) as Record<string, ComandaStatus>;
    return parsed && typeof parsed === "object"
      ? { ...DEFAULT_STATUSES, ...parsed }
      : { ...DEFAULT_STATUSES };
  } catch {
    return { ...DEFAULT_STATUSES };
  }
}

function saveCookingStatuses(next: Record<string, ComandaStatus>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(COOKING_STATUSES_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota failures
  }
}

function loadDetachedSlugs(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(DETACHED_RECIPES_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? new Set(parsed.filter((item): item is string => typeof item === "string"))
      : new Set();
  } catch {
    return new Set();
  }
}

function saveDetachedSlugs(slugs: Set<string>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DETACHED_RECIPES_KEY, JSON.stringify([...slugs]));
  } catch {
    // ignore storage quota failures
  }
}

/**
 * Crisp serrated paper tear edge rendered as an inline vector polygon so
 * the torn-off stub and detached comanda align cleanly in both dark and light themes.
 */
function TornPaperEdge({
  direction,
  className = "",
}: {
  direction: "top" | "bottom";
  className?: string;
}) {
  // 20 organic jagged teeth across 240px width
  const teethPoints =
    direction === "bottom"
      ? "0,0 240,0 240,4 231,11 223,5 213,12 204,4 195,11 186,5 176,12 167,4 158,10 148,5 138,12 128,4 118,11 108,5 98,12 88,4 78,10 68,5 58,12 48,4 38,11 28,5 18,12 9,4 0,10"
      : "0,12 240,12 240,7 231,2 223,8 213,1 204,8 195,2 186,8 176,1 167,8 158,3 148,8 138,1 128,8 118,2 108,8 98,1 88,8 78,3 68,8 58,1 48,8 38,2 28,8 18,1 9,8 0,3";

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 240 12"
      preserveAspectRatio="none"
      className={`block w-full h-3 pointer-events-none select-none ${className}`}
    >
      <polygon points={teethPoints} className="fill-current" />
    </svg>
  );
}

export function CookingPage({
  locale,
  recipes,
  initialFilteredRecipes,
  recipeBodies = {},
  initialSearchQuery = "",
}: CookingPageProps) {
  const { t } = useTranslation();
  const [stationFilter, setStationFilter] = useState<"all" | MealStation>("all");
  const [query, setQuery] = useState(initialSearchQuery);

  const { items: hyperdownRecipes, loading: searchingRecipes } = useHyperdownSearch<RecipeMeta>({
    scope: "recipes",
    query,
    locale,
    initialItems: recipes,
    initialSearchQuery,
    initialSearchResults: initialFilteredRecipes,
  });

  // Track kitchen pass status per comanda (SSR-safe defaults, hydrated from localStorage after mount)
  const [statuses, setStatuses] = useState<Record<string, ComandaStatus>>(() => ({
    ...DEFAULT_STATUSES,
  }));

  // Highlighted comanda on the pass rail
  const [highlightedSlug, setHighlightedSlug] = useState<string>("chicken-catupiry-pancakes");
  const [detachedSlugs, setDetachedSlugs] = useState<Set<string>>(() => new Set());
  const [tearingSlug, setTearingSlug] = useState<string | null>(null);
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeMeta | null>(null);
  const [scaleFactor, setScaleFactor] = useState<number>(1);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const tearTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      setStatuses(loadCookingStatuses());
      setDetachedSlugs(loadDetachedSlugs());
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  const filtered = useMemo(() => {
    if (stationFilter === "all") return hyperdownRecipes;
    return hyperdownRecipes.filter(
      (r) => normalizeMealStation(r.mealType || "salgado") === stationFilter,
    );
  }, [hyperdownRecipes, stationFilter]);

  // Eagerly preload optimized recipe dish thumbnails so tickets paint instantly
  useEffect(() => {
    preloadImages(
      recipes.map((r) => getThumbnailSrc(resolveRecipeCover(r.slug, r.cover))),
      recipes.length,
    );
  }, [recipes]);

  useEffect(() => {
    return () => {
      if (tearTimeoutRef.current !== null) {
        window.clearTimeout(tearTimeoutRef.current);
      }
    };
  }, []);

  const activeRecipeViews = usePathCount(
    selectedRecipe ? `/cooking/${selectedRecipe.slug}` : "/cooking",
    false,
  );

  const activeHighlightSlug = useMemo(() => {
    if (filtered.some((r) => r.slug === highlightedSlug)) return highlightedSlug;
    return filtered[0]?.slug || "";
  }, [filtered, highlightedSlug]);

  const counts = useMemo(() => {
    let queued = 0;
    let preparing = 0;
    let plated = 0;
    for (const r of recipes) {
      const st = statuses[r.slug] || "aguardando";
      if (st === "aguardando") queued++;
      else if (st === "em-preparo") preparing++;
      else plated++;
    }
    return { queued, preparing, plated };
  }, [recipes, statuses]);

  const statusMeta = (status: ComandaStatus) => {
    if (status === "aguardando") {
      return {
        label: t(($) => $.cooking.statusQueued),
        accent:
          "border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300 bg-stone-100 dark:bg-stone-800/80",
      };
    }
    if (status === "em-preparo") {
      return {
        label: t(($) => $.cooking.statusPreparing),
        accent:
          "border-[#C60000]/40 text-[#A30000] dark:text-[#FCA5A5] bg-[#C60000]/10 dark:bg-[#C60000]/20",
      };
    }
    return {
      label: t(($) => $.cooking.statusPlated),
      accent:
        "border-emerald-700/35 text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50",
    };
  };

  const toggleStatus = (slug: string) => {
    setStatuses((prev) => {
      const nextStatus = nextComandaStatus(prev[slug] || "aguardando");
      if (nextStatus === "em-preparo") {
        setHighlightedSlug(slug);
      }
      const updated = { ...prev, [slug]: nextStatus };
      saveCookingStatuses(updated);
      return updated;
    });
  };

  const toggleCheck = (key: string) => {
    setCheckedItems((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const openRecipeSheet = (recipe: RecipeMeta) => {
    setHighlightedSlug(recipe.slug);
    setScaleFactor(1);
    trackPathVisit(`/cooking/${recipe.slug}`, {
      category: "recipe",
      title: recipe.title,
      forceIncrement: true,
    });

    // Automatically move queued recipes into active preparation when opened
    setStatuses((prev) => {
      const current = prev[recipe.slug] || "aguardando";
      if (current !== "aguardando") return prev;
      const updated = { ...prev, [recipe.slug]: "em-preparo" as ComandaStatus };
      saveCookingStatuses(updated);
      return updated;
    });

    const alreadyDetached = detachedSlugs.has(recipe.slug);
    if (alreadyDetached) {
      setSelectedRecipe(recipe);
      return;
    }

    // Play tactile tear-off animation on the comanda before opening the instructions drawer
    if (tearTimeoutRef.current !== null) {
      window.clearTimeout(tearTimeoutRef.current);
    }
    setTearingSlug(recipe.slug);

    tearTimeoutRef.current = window.setTimeout(() => {
      setDetachedSlugs((prev) => {
        const next = new Set(prev);
        next.add(recipe.slug);
        saveDetachedSlugs(next);
        return next;
      });
      setTearingSlug(null);
      setSelectedRecipe(recipe);
      tearTimeoutRef.current = null;
    }, 260);
  };

  const activeParsed = useMemo(
    () => (selectedRecipe ? parseRecipeMarkdown(recipeBodies[selectedRecipe.slug] ?? "") : null),
    [selectedRecipe, recipeBodies],
  );

  return (
    <div className="bg-[#EFECE6] dark:bg-[#0D0D0F] text-[#141414] dark:text-stone-100 min-h-screen pb-20 transition-colors duration-200">
      {/* Minimalist Kitchen Pass Header */}
      <section className="bg-[#F9F8F6] dark:bg-[#121215] border-b border-stone-200 dark:border-stone-800/80">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <p className="text-xs font-mono text-[#A30000] dark:text-[#E04F4F] mb-2">
                {t(($) => $.cooking.kicker)}
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl font-medium tracking-tight text-[#141414] dark:text-white">
                {t(($) => $.cooking.title)}
              </h1>
              <p className="mt-2.5 text-sm sm:text-base text-stone-600 dark:text-stone-400 max-w-xl">
                {t(($) => $.cooking.subtitle)}
              </p>
            </div>

            {/* Clean Kitchen Summary, HyperDown Search & Station Filter */}
            <div className="flex flex-col lg:items-end gap-3 w-full lg:w-auto">
              <div className="flex items-center gap-4 text-xs font-mono text-stone-600 dark:text-stone-400 tabular-nums">
                <span>
                  {t(($) => $.cooking.queued)}:{" "}
                  <strong className="text-[#141414] dark:text-stone-100">{counts.queued}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-[#A30000] dark:text-[#F87171]">
                  {t(($) => $.cooking.preparing)}: <strong>{counts.preparing}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-800 dark:text-emerald-400">
                  {t(($) => $.cooking.plated)}: <strong>{counts.plated}</strong>
                </span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full lg:w-auto">
                <div className="relative w-full sm:w-64">
                  <label htmlFor="cooking-search" className="sr-only">
                    {t(($) => $.cooking.searchPlaceholder)}
                  </label>
                  {searchingRecipes ? (
                    <Loader2 className="w-4 h-4 text-stone-400/75 animate-spin absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  ) : (
                    <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  )}
                  <input
                    id="cooking-search"
                    data-testid="cooking-search-input"
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t(($) => $.cooking.searchPlaceholder)}
                    className="w-full pl-10 pr-9 py-2 text-sm bg-[#FFFFFF] dark:bg-[#19191C] border border-stone-300 dark:border-stone-700 text-[#141414] dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 rounded-lg focus:outline-none focus:border-[#141414] dark:focus:border-stone-400 transition-colors"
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

                <div className="flex items-center gap-1 p-1 bg-stone-200/80 dark:bg-stone-900 border border-transparent dark:border-stone-800 rounded-lg w-fit shrink-0">
                  {(
                    [
                      { id: "all", label: t(($) => $.cooking.filterAll) },
                      { id: "savory", label: t(($) => $.cooking.filterSavory) },
                      { id: "sweet", label: t(($) => $.cooking.filterSweet) },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      data-testid={`kitchen-filter-${tab.id}`}
                      aria-pressed={stationFilter === tab.id}
                      onClick={() => setStationFilter(tab.id)}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        stationFilter === tab.id
                          ? "bg-[#FFFFFF] dark:bg-stone-100 text-[#141414] shadow-xs"
                          : "text-stone-600 dark:text-stone-400 hover:text-[#141414] dark:hover:text-white"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Brushed Steel Ticket Rail + Tear-Off Order Ticket Pass (Horizontal Clothesline on Mobile) */}
      <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-8">
        {filtered.length === 0 ? (
          <div className="py-16 text-center rounded-2xl border border-dashed border-stone-300 dark:border-stone-800 bg-[#F9F8F6]/70 dark:bg-[#121215]/70 px-6">
            <p className="font-serif text-xl text-stone-800 dark:text-stone-200">
              {t(($) => $.cooking.noRecipesMatch)}
            </p>
            <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
              {t(($) => $.cooking.tryAdjusting)}
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setStationFilter("all");
              }}
              className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FFFFFF] dark:bg-[#19191C] text-[#141414] dark:text-stone-100 hover:border-[#141414] dark:hover:border-stone-400 transition-colors cursor-pointer"
            >
              {t(($) => $.articles.resetFilters)}
            </button>
          </div>
        ) : (
          <div
            data-testid="cooking-varal-scroll"
            className="overflow-x-auto md:overflow-visible snap-x snap-mandatory md:snap-none no-scrollbar -mx-5 px-5 sm:-mx-8 sm:px-8 md:mx-0 md:px-0 pb-6 md:pb-0"
          >
            <div className="w-max min-w-full md:w-full">
              {/* Continuous Horizontal Brushed Aluminum Rail with Gliding Active Clip */}
              <div
                aria-hidden="true"
                className="h-5 rounded-full bg-gradient-to-b from-stone-400 via-stone-300 to-stone-500 dark:from-stone-600 dark:via-stone-700 dark:to-stone-800 border border-stone-500/40 dark:border-stone-600/60 shadow-sm relative flex flex-nowrap gap-5 md:grid md:grid-cols-2 lg:grid-cols-4 md:gap-6 items-center"
              >
                {filtered.map((item) => {
                  const isHighlighted = item.slug === activeHighlightSlug;
                  return (
                    <div
                      key={item.slug}
                      className="w-[78vw] max-w-[300px] sm:w-[290px] md:w-auto shrink-0 flex items-center justify-center relative"
                    >
                      <span className="w-8 h-1 rounded-full bg-stone-600/50 dark:bg-stone-950/60" />
                      {isHighlighted && (
                        <motion.span
                          layoutId="kitchen-rail-clip"
                          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                          className="absolute w-14 h-2 rounded-full bg-[#C60000] shadow-[0_0_12px_rgba(198,0,0,0.55)]"
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Paper-Slip Tickets: Horizontal Clothesline ("Varal") on Mobile, Grid on Desktop */}
              <div className="flex flex-nowrap gap-5 md:grid md:grid-cols-2 lg:grid-cols-4 md:gap-6 -mt-2 relative z-10 items-start">
                <AnimatePresence initial={false}>
                  {filtered.map((recipe, idx) => {
                    const status = statuses[recipe.slug] || "aguardando";
                    const meta = statusMeta(status);
                    const isHighlighted = recipe.slug === activeHighlightSlug;
                    const isDetached = detachedSlugs.has(recipe.slug);
                    const isTearing = tearingSlug === recipe.slug;
                    const restingAngle = idx % 2 === 0 ? -1.15 : 1.05;
                    const parsed = parseRecipeMarkdown(recipeBodies[recipe.slug] ?? "");
                    const firstIngredients = parsed.ingredientGroups
                      .flatMap((g) => g.items)
                      .slice(0, 4);
                    const cadence = getRecipeHandwritingCadence(recipe.slug, idx);
                    const recipeCover = resolveRecipeCover(recipe.slug, recipe.cover);
                    const recipeThumb = getThumbnailSrc(recipeCover);

                    return (
                      <div
                        key={recipe.slug}
                        data-testid={`comanda-${recipe.slug}`}
                        data-highlighted={isHighlighted ? "true" : "false"}
                        data-detached={isDetached ? "true" : "false"}
                        className="w-[78vw] max-w-[300px] sm:w-[290px] md:w-auto shrink-0 snap-center flex flex-col"
                      >
                        {/* Torn Top Stub Remaining Clipped to the Rail Once Detached */}
                        <AnimatePresence>
                          {(isDetached || isTearing) && (
                            <motion.div
                              key="torn-stub"
                              data-testid={`comanda-stub-${recipe.slug}`}
                              initial={{ opacity: 0, scaleY: 0.6 }}
                              animate={{ opacity: 1, scaleY: 1 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                              style={{ transformOrigin: "top center" }}
                              className="relative z-10 flex flex-col"
                            >
                              <div className="h-7 bg-stone-100 dark:bg-stone-900 border-x border-t border-stone-300/90 dark:border-stone-800 rounded-t-sm px-4 flex items-center justify-between">
                                <span className="w-7 h-1 rounded-full bg-stone-400 dark:bg-stone-600" />
                                <span className="font-mono text-[9.5px] uppercase tracking-wider text-stone-400 dark:text-stone-500 tabular-nums">
                                  {formatComandaNumber(idx)}
                                </span>
                              </div>
                              <TornPaperEdge
                                direction="bottom"
                                className="text-stone-100 dark:text-stone-900"
                              />
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* Main Paper-Slip Comanda Body */}
                        <motion.article
                          onClick={() => setHighlightedSlug(recipe.slug)}
                          initial={{ opacity: 0, y: -24 }}
                          animate={
                            isTearing
                              ? {
                                  opacity: 1,
                                  y: 26,
                                  rotate: idx % 2 === 0 ? -3.2 : 3.0,
                                  scale: 0.985,
                                }
                              : isDetached
                                ? {
                                    opacity: 1,
                                    y: 12,
                                    rotate: restingAngle,
                                    scale: 1,
                                  }
                                : {
                                    opacity: 1,
                                    y: isHighlighted ? -4 : 0,
                                    rotate: 0,
                                    scale: 1,
                                  }
                          }
                          exit={{ opacity: 0, y: -18, transition: { duration: 0.16 } }}
                          transition={
                            isTearing
                              ? { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
                              : {
                                  duration: 0.36,
                                  delay: isDetached ? 0 : idx * 0.05,
                                  ease: [0.16, 1, 0.3, 1],
                                }
                          }
                          className={`group relative flex flex-col bg-[#FCFBF7] dark:bg-[#19181B] border-x transition-[border-color,box-shadow] duration-200 ${
                            isDetached || isTearing ? "border-t-0" : "border-t rounded-t-sm"
                          } ${
                            isHighlighted
                              ? "border-[#C60000] shadow-[0_22px_46px_-14px_rgba(198,0,0,0.3)] dark:shadow-[0_26px_52px_-14px_rgba(198,0,0,0.44)] z-20"
                              : isDetached
                                ? "border-stone-300/90 dark:border-stone-700/90 shadow-[0_22px_40px_-14px_rgba(0,0,0,0.24)] dark:shadow-[0_24px_46px_-14px_rgba(0,0,0,0.68)] z-10"
                                : "border-stone-300/90 dark:border-stone-800 shadow-md z-10"
                          }`}
                        >
                          {/* Torn Top Serration When Detached */}
                          {isDetached || isTearing ? (
                            <div className="-mt-3 relative z-20">
                              <TornPaperEdge
                                direction="top"
                                className="text-[#FCFBF7] dark:text-[#19181B]"
                              />
                              <div className="h-2 bg-[#FCFBF7] dark:bg-[#19181B]" />
                              {isTearing && (
                                <motion.div
                                  aria-hidden="true"
                                  initial={{ opacity: 0.9, scaleX: 0 }}
                                  animate={{ opacity: 0, scaleX: 1 }}
                                  transition={{ duration: 0.24 }}
                                  style={{ transformOrigin: "left center" }}
                                  className="absolute inset-x-0 top-1.5 h-0.5 bg-[#C60000]"
                                />
                              )}
                            </div>
                          ) : (
                            /* Intact Top Pass Bar (Origin-Left Sweep) */
                            <div className="relative h-7 border-b border-dashed border-stone-300 dark:border-stone-700/80 bg-stone-100 dark:bg-stone-900 overflow-hidden flex items-center justify-between px-4">
                              <motion.div
                                aria-hidden="true"
                                initial={false}
                                animate={{ scaleX: isHighlighted ? 1 : 0 }}
                                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                                style={{ transformOrigin: "left center" }}
                                className="absolute inset-0 bg-[#C60000]"
                              />
                              <div
                                className={`relative z-10 w-7 h-1 rounded-full transition-colors duration-200 ${
                                  isHighlighted ? "bg-white/80" : "bg-stone-400 dark:bg-stone-600"
                                }`}
                              />
                              <AnimatePresence mode="wait">
                                {isHighlighted && (
                                  <motion.span
                                    key="active-tag"
                                    initial={{ opacity: 0, x: 8 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: 6 }}
                                    transition={{ duration: 0.18 }}
                                    className="relative z-10 inline-flex items-center gap-1 text-[10px] font-mono tracking-wider uppercase text-white"
                                  >
                                    <Sparkles className="w-3 h-3" />
                                    {t(($) => $.cooking.highlighted)}
                                  </motion.span>
                                )}
                              </AnimatePresence>
                            </div>
                          )}

                          {/* Dish Editorial Photograph */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openRecipeSheet(recipe);
                            }}
                            className="relative h-40 w-full overflow-hidden bg-stone-900 cursor-pointer text-left"
                          >
                            <SmartImage
                              src={recipeThumb}
                              alt={recipe.title}
                              fallbackTitle={recipe.title}
                              darkFallback
                              loading="eager"
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/72 via-black/15 to-transparent" />
                            <span className="absolute bottom-2.5 left-4 font-mono text-xs font-semibold text-white/95 tabular-nums">
                              {formatComandaNumber(idx)}
                              {recipe.cuisine ? ` · ${recipe.cuisine}` : ""}
                            </span>
                          </button>

                          {/* Ticket Header with Legible Handwritten Ink & Rough-Notation Status */}
                          <div className="px-5 pt-4 pb-3.5 border-b border-dashed border-stone-300 dark:border-stone-700/80">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-[11px] font-mono text-stone-500 dark:text-stone-400 truncate">
                                  {recipe.courseType}
                                </span>
                                {isDetached && (
                                  <span
                                    data-testid={`detached-mark-${recipe.slug}`}
                                    className="font-hand text-[14px] text-[#A30000] dark:text-[#F87171] tracking-wide shrink-0"
                                  >
                                    · {t(($) => $.cooking.detached)}
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleStatus(recipe.slug);
                                }}
                                className={`px-2.5 py-0.5 rounded border transition-colors cursor-pointer shrink-0 ${meta.accent}`}
                                aria-label={`${recipe.title}: ${meta.label}`}
                              >
                                <AnimatePresence mode="wait" initial={false}>
                                  <motion.span
                                    key={status}
                                    initial={{ opacity: 0, y: -4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: 4 }}
                                    transition={{ duration: 0.14 }}
                                    className="inline-block font-hand text-[15px] leading-snug tracking-wide"
                                  >
                                    <HandwrittenInk
                                      type={status === "pronto" ? "underline" : "circle"}
                                      color={status === "pronto" ? "#10B981" : "#C60000"}
                                      strokeWidth={1.6}
                                      padding={3}
                                      show={status !== "aguardando" && !isTearing}
                                      repositionKey={`${isDetached}-${isHighlighted}`}
                                      repositionDelayMs={isDetached ? 420 : 60}
                                    >
                                      {meta.label}
                                    </HandwrittenInk>
                                  </motion.span>
                                </AnimatePresence>
                              </button>
                            </div>

                            <h2 className="mt-2.5 font-hand text-[22px] leading-[1.18] tracking-[0.01em] text-[#1A202C] dark:text-[#F3EDE2]">
                              <HandwrittenReveal
                                delay={cadence.baseDelay + 0.08}
                                duration={cadence.titleDuration}
                              >
                                <HandwrittenInk
                                  type="underline"
                                  color="#C60000"
                                  strokeWidth={1.9}
                                  padding={1}
                                  show={isHighlighted && !isTearing}
                                  repositionKey={`${isDetached}-${isHighlighted}`}
                                  repositionDelayMs={isDetached ? 420 : 60}
                                >
                                  {recipe.title}
                                </HandwrittenInk>
                              </HandwrittenReveal>
                            </h2>
                          </div>

                          {/* Timing & Yield Grid (Printed Labels + Handwritten Reveal Values) */}
                          <div className="px-5 py-2.5 border-b border-dashed border-stone-300 dark:border-stone-700/80 grid grid-cols-3 gap-2 bg-stone-50/75 dark:bg-stone-900/45">
                            <div>
                              <span className="block text-[10px] font-mono uppercase tracking-wider text-stone-400 dark:text-stone-500">
                                {t(($) => $.cooking.prep)}
                              </span>
                              <HandwrittenReveal
                                delay={cadence.baseDelay + 0.24}
                                duration={cadence.metaDuration}
                                className="font-hand text-[17px] leading-tight text-[#1E2430] dark:text-[#EFE9DE]"
                              >
                                {recipe.prepTime || "—"}
                              </HandwrittenReveal>
                            </div>
                            <div>
                              <span className="block text-[10px] font-mono uppercase tracking-wider text-stone-400 dark:text-stone-500">
                                {t(($) => $.cooking.cook)}
                              </span>
                              <HandwrittenReveal
                                delay={cadence.baseDelay + 0.34}
                                duration={cadence.metaDuration}
                                className="font-hand text-[17px] leading-tight text-[#1E2430] dark:text-[#EFE9DE]"
                              >
                                {recipe.cookTime || "—"}
                              </HandwrittenReveal>
                            </div>
                            <div>
                              <span className="block text-[10px] font-mono uppercase tracking-wider text-stone-400 dark:text-stone-500">
                                {t(($) => $.cooking.serves)}
                              </span>
                              <HandwrittenReveal
                                delay={cadence.baseDelay + 0.44}
                                duration={cadence.metaDuration}
                                className="font-hand text-[17px] leading-tight text-[#1E2430] dark:text-[#EFE9DE]"
                              >
                                {recipe.servings !== undefined && recipe.servings !== null
                                  ? String(recipe.servings)
                                  : "—"}
                              </HandwrittenReveal>
                            </div>
                          </div>

                          {/* Handwritten Mise en Place Notes on Ruled Comanda Paper */}
                          <div className="px-5 py-4 flex-1 comanda-ruled-paper">
                            <p className="text-[10px] font-mono uppercase tracking-wider text-stone-400 dark:text-stone-500 mb-2">
                              {t(($) => $.cooking.miseEnPlace)}
                            </p>
                            {firstIngredients.length > 0 && (
                              <ul className="space-y-1 font-hand text-[17.5px] leading-[28px] tracking-[0.01em] text-[#1E2534] dark:text-[#E7E1D5]">
                                {firstIngredients.map((ing, i) => (
                                  <li
                                    key={`${recipe.slug}-ing-${ing}`}
                                    className="flex items-start gap-2"
                                  >
                                    <span className="text-[#C60000] select-none">–</span>
                                    <HandwrittenReveal
                                      delay={cadence.baseDelay + 0.46 + i * cadence.itemStagger}
                                      duration={cadence.itemDuration}
                                      className="line-clamp-2 pr-1.5"
                                    >
                                      {renderInlineMarkdown(ing)}
                                    </HandwrittenReveal>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>

                          {/* Ticket Footer Action */}
                          <div className="px-5 pt-3 pb-5 border-t border-dashed border-stone-300 dark:border-stone-700/80 space-y-2">
                            <button
                              type="button"
                              data-testid={`open-recipe-${recipe.slug}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                openRecipeSheet(recipe);
                              }}
                              className={`w-full py-2.5 px-4 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                                isHighlighted
                                  ? "bg-[#C60000] text-white hover:bg-[#A30000]"
                                  : "bg-[#141414] dark:bg-stone-100 text-white dark:text-[#141414] hover:bg-[#C60000] dark:hover:bg-[#C60000] dark:hover:text-white"
                              }`}
                            >
                              {t(($) => $.cooking.openSheet)}
                            </button>
                          </div>

                          {/* Serrated Bottom Paper Edge */}
                          <div className="h-2.5 bg-[#EFECE6] dark:bg-[#0D0D0F] comanda-edge-bottom rotate-180" />
                        </motion.article>
                      </div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Chef's Recipe Instructions Drawer */}
      <AnimatePresence>
        {selectedRecipe && activeParsed && (
          <motion.dialog
            open
            aria-modal="true"
            aria-label={selectedRecipe.title}
            data-testid="recipe-sheet-drawer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 m-0 p-0 max-w-none max-h-none w-full h-full border-0 bg-black/70 backdrop-blur-xs flex justify-end"
            onClick={() => setSelectedRecipe(null)}
          >
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="w-full max-w-2xl bg-[#F9F8F6] dark:bg-[#141416] text-[#141414] dark:text-stone-100 h-full overflow-y-auto shadow-2xl border-l border-stone-300 dark:border-stone-800 p-6 sm:p-10"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 pb-6 border-b border-stone-200 dark:border-stone-800">
                <div>
                  <p className="text-xs font-mono text-[#A30000] dark:text-[#E04F4F]">
                    {[selectedRecipe.courseType, selectedRecipe.cuisine, selectedRecipe.difficulty]
                      .filter(Boolean)
                      .join(" · ")}
                    {" · "}
                    <span className="text-stone-500 dark:text-stone-400 tabular-nums">
                      {formatVisitCount(activeRecipeViews, locale)}{" "}
                      {activeRecipeViews === 1
                        ? t(($) => $.analytics.viewSingle)
                        : t(($) => $.analytics.views)}
                    </span>
                  </p>
                  <h2 className="mt-1 font-serif text-3xl font-medium text-[#141414] dark:text-white">
                    {selectedRecipe.title}
                  </h2>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    data-testid="drawer-status-toggle"
                    onClick={() => toggleStatus(selectedRecipe.slug)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                      statusMeta(statuses[selectedRecipe.slug] || "aguardando").accent
                    }`}
                  >
                    {statusMeta(statuses[selectedRecipe.slug] || "aguardando").label}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedRecipe(null)}
                    aria-label={t(($) => $.cooking.closeSheet)}
                    className="w-9 h-9 rounded-lg border border-stone-300 dark:border-stone-700 flex items-center justify-center text-stone-600 dark:text-stone-300 hover:text-[#141414] dark:hover:text-white hover:border-[#141414] dark:hover:border-stone-500 cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Plated Dish Hero Photograph */}
              <div className="mt-6 rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800 aspect-[16/9] bg-stone-900">
                <SmartImage
                  src={resolveRecipeCover(selectedRecipe.slug, selectedRecipe.cover)}
                  alt={selectedRecipe.title}
                  fallbackTitle={selectedRecipe.title}
                  darkFallback
                  className="w-full h-full object-cover"
                  loading="eager"
                />
              </div>

              <p className="mt-5 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                {renderInlineMarkdown(activeParsed.intro || selectedRecipe.description || "")}
              </p>

              {/* Timing & Live Portion Scaler */}
              <div className="mt-6 p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#1B1B1F] border border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-5 text-xs font-mono text-stone-600 dark:text-stone-300 tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#C60000]" />
                    {selectedRecipe.prepTime || "—"}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-[#C60000]" />
                    {selectedRecipe.cookTime || "—"}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Utensils className="w-3.5 h-3.5 text-[#C60000]" />
                    {Math.max(
                      1,
                      Math.round(
                        (parseFloat(String(selectedRecipe.servings ?? "")) || 2) * scaleFactor,
                      ),
                    )}{" "}
                    {t(($) => $.cooking.servingsUnit)}
                  </span>
                </div>

                <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-stone-900 rounded-lg">
                  {[0.5, 1, 1.5, 2].map((mult) => (
                    <button
                      key={mult}
                      type="button"
                      onClick={() => setScaleFactor(mult)}
                      className={`px-2.5 py-1 text-xs font-mono rounded-md transition-colors cursor-pointer ${
                        scaleFactor === mult
                          ? "bg-[#141414] dark:bg-stone-100 text-white dark:text-[#141414]"
                          : "text-stone-600 dark:text-stone-400 hover:text-[#141414] dark:hover:text-white"
                      }`}
                    >
                      {mult}×
                    </button>
                  ))}
                </div>
              </div>

              {/* Interactive Mise en Place Checklist */}
              {activeParsed.ingredientGroups.length > 0 && (
                <div className="mt-8">
                  <h3 className="text-xs font-mono tracking-wider text-[#A30000] dark:text-[#E04F4F] mb-4">
                    {t(($) => $.cooking.ingredientsHeading)}
                  </h3>
                  <div className="space-y-5">
                    {activeParsed.ingredientGroups.map((group) => (
                      <div key={group.title}>
                        {activeParsed.ingredientGroups.length > 1 && (
                          <h4 className="font-serif text-base font-medium text-[#141414] dark:text-stone-100 mb-2">
                            {group.title}
                          </h4>
                        )}
                        <ul className="space-y-2">
                          {group.items.map((item, idx) => {
                            const key = `ing-${selectedRecipe.slug}-${group.title}-${idx}`;
                            const done = !!checkedItems[key];
                            const scaled = scaleIngredientLine(item, scaleFactor);
                            return (
                              <li key={key}>
                                <button
                                  type="button"
                                  onClick={() => toggleCheck(key)}
                                  className={`w-full text-left flex items-start gap-3 p-2.5 rounded-lg border transition-colors cursor-pointer ${
                                    done
                                      ? "bg-stone-100/70 dark:bg-stone-900/50 border-stone-200 dark:border-stone-800 text-stone-400 dark:text-stone-500"
                                      : "bg-[#FFFFFF] dark:bg-[#1B1B1F] border-stone-200 dark:border-stone-800 text-stone-800 dark:text-stone-200 hover:border-stone-400 dark:hover:border-stone-600"
                                  }`}
                                >
                                  <span
                                    className={`mt-1 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                      done
                                        ? "bg-[#C60000] border-[#C60000] text-white"
                                        : "border-stone-400 dark:border-stone-600"
                                    }`}
                                  >
                                    {done && <Check className="w-3 h-3" />}
                                  </span>
                                  <HandwrittenReveal
                                    delay={0.08 + idx * 0.045}
                                    duration={0.46}
                                    className="font-hand text-[19px] leading-snug tracking-[0.01em]"
                                  >
                                    <HandwrittenInk
                                      type="strike-through"
                                      color="#C60000"
                                      strokeWidth={2}
                                      show={done}
                                    >
                                      {renderInlineMarkdown(scaled)}
                                    </HandwrittenInk>
                                  </HandwrittenReveal>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Preparation Steps */}
              {activeParsed.steps.length > 0 && (
                <div className="mt-9">
                  <h3 className="text-xs font-mono tracking-wider text-[#A30000] dark:text-[#E04F4F] mb-4">
                    {t(($) => $.cooking.stepsHeading)}
                  </h3>
                  <div className="space-y-6">
                    {activeParsed.steps.map((group) => (
                      <div key={group.title}>
                        {activeParsed.steps.length > 1 && (
                          <h4 className="font-serif text-base font-medium text-[#141414] dark:text-stone-100 mb-2.5">
                            {group.title}
                          </h4>
                        )}
                        <ol className="space-y-3">
                          {group.items.map((step, i) => {
                            const key = `step-${selectedRecipe.slug}-${group.title}-${i}`;
                            const done = !!checkedItems[key];
                            return (
                              <li key={key}>
                                <button
                                  type="button"
                                  onClick={() => toggleCheck(key)}
                                  className={`w-full text-left flex items-start gap-3.5 p-3.5 rounded-xl border transition-colors cursor-pointer ${
                                    done
                                      ? "bg-stone-100 dark:bg-stone-900/50 border-stone-200 dark:border-stone-800 text-stone-400 dark:text-stone-600"
                                      : "bg-[#FFFFFF] dark:bg-[#1B1B1F] border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:border-stone-400 dark:hover:border-stone-600"
                                  }`}
                                >
                                  <span className="font-mono text-xs font-semibold tabular-nums text-[#C60000] pt-0.5 shrink-0">
                                    {String(i + 1).padStart(2, "0")}
                                  </span>
                                  <span className="text-sm leading-relaxed">
                                    {renderInlineMarkdown(step)}
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ol>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Chef Notes / Tips Section (never renders empty items or empty section) */}
              {activeParsed.tips.length > 0 && (
                <div className="mt-9 pt-6 border-t border-stone-200 dark:border-stone-800">
                  <h3 className="text-xs font-mono tracking-wider text-[#A30000] dark:text-[#E04F4F] mb-3.5">
                    {t(($) => $.cooking.tipsHeading)}
                  </h3>
                  <ul className="space-y-2.5 text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                    {activeParsed.tips.map((tip) => (
                      <li
                        key={tip}
                        className="p-3.5 rounded-xl bg-[#FFFFFF] dark:bg-[#1B1B1F] border border-stone-200 dark:border-stone-800 flex items-start gap-2.5"
                      >
                        <span className="text-[#C60000] font-mono select-none">•</span>
                        <span>{renderInlineMarkdown(tip)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </motion.div>
          </motion.dialog>
        )}
      </AnimatePresence>
    </div>
  );
}
