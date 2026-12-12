import { useEffect, useMemo, useRef, useState } from "react";

import { ChevronDown, ChevronUp } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import {
  deriveSpinePaletteFromColor,
  extractDominantColor,
  getCachedDominantColor,
} from "@/components/3d/BookExhibitionStage/dominantColor";
import {
  getBookLeatherStyle,
  type BookSpineStyle,
} from "@/components/3d/BookExhibitionStage/leather";
import {
  DEFAULT_STUDIO_LIGHT,
  computeBookshelfShadowRig,
  studioLightToPercent,
  type StudioLightPosition,
} from "@/components/3d/BookExhibitionStage/materials";

import { buildBookcaseTiers } from "./layout";
import { buildCylindricalSpineLightGradient, computeDirectionalCastShadow } from "./lightPhysics";

import type { Book } from "@indago/hyper-json";

interface SpineGeometry {
  shelfHeight: string;
  shelfWidth: string;
}

const EDITION_GEOMETRY: Record<string, SpineGeometry> = {
  "1984": {
    shelfHeight: "h-[12.5rem] sm:h-[13.5rem]",
    shelfWidth: "w-[2.45rem] sm:w-[2.7rem]",
  },
  dracula: {
    shelfHeight: "h-[13.75rem] sm:h-[14.75rem]",
    shelfWidth: "w-[2.7rem] sm:w-[3rem]",
  },
  "the-hunger-games": {
    shelfHeight: "h-[12rem] sm:h-[13rem]",
    shelfWidth: "w-[2.5rem] sm:w-[2.8rem]",
  },
  divergent: {
    shelfHeight: "h-[13rem] sm:h-[14rem]",
    shelfWidth: "w-[2.55rem] sm:w-[2.85rem]",
  },
  "harry-potter": {
    shelfHeight: "h-[14.25rem] sm:h-[15.25rem]",
    shelfWidth: "w-[2.8rem] sm:w-[3.1rem]",
  },
};

const FALLBACK_GEOMETRY: SpineGeometry = {
  shelfHeight: "h-[13.25rem]",
  shelfWidth: "w-[2.65rem]",
};

interface BookShelfDisplayProps {
  books: Book[];
  selectedBookId: string;
  onSelectBook: (id: string) => void;
  studioLight?: StudioLightPosition;
}

/**
 * Edition-specific raised spine tooling (ribs, double bands, Victorian medallion, or clean cloth rules).
 */
function SpineTooling({
  style,
  position,
  ruleColor,
  isSelected,
}: {
  style: BookSpineStyle;
  position: "top" | "bottom";
  ruleColor: string;
  isSelected: boolean;
}) {
  const accent = isSelected ? "#C60000" : ruleColor;
  const ribGradient =
    "linear-gradient(180deg, rgba(255,255,255,0.24) 0%, rgba(0,0,0,0.06) 55%, rgba(0,0,0,0.34) 100%)";

  if (style === "cloth-minimal") {
    return (
      <div aria-hidden="true" className="relative z-10 w-full space-y-1 px-0.5">
        <span style={{ backgroundColor: accent }} className="block w-full h-[2px] opacity-85" />
      </div>
    );
  }

  if (style === "double-band") {
    return (
      <div aria-hidden="true" className="relative z-10 w-full space-y-1 px-0.5">
        <span
          className="block w-full h-[2.5px] rounded-full shadow-[0_1.5px_2px_rgba(0,0,0,0.35)]"
          style={{ background: ribGradient }}
        />
        <span
          className="block w-full h-[2.5px] rounded-full shadow-[0_1.5px_2px_rgba(0,0,0,0.35)]"
          style={{ background: ribGradient }}
        />
        <span style={{ backgroundColor: accent }} className="block w-full h-[1px]" />
      </div>
    );
  }

  if (style === "medallion") {
    return (
      <div
        aria-hidden="true"
        className="relative z-10 w-full flex flex-col items-center gap-1 px-0.5"
      >
        <span style={{ backgroundColor: accent }} className="block w-full h-[1px]" />
        <span
          style={{ borderColor: accent }}
          className="w-2.5 h-2.5 rotate-45 border bg-black/15"
        />
        {position === "top" && (
          <span
            className="block w-full h-[2.5px] rounded-full shadow-[0_1.5px_2px_rgba(0,0,0,0.35)]"
            style={{ background: ribGradient }}
          />
        )}
      </div>
    );
  }

  if (style === "ribbed-edition") {
    return (
      <div aria-hidden="true" className="relative z-10 w-full space-y-1 px-0.5">
        <span className="block w-full h-[2px] rounded-full" style={{ background: ribGradient }} />
        <span className="block w-full h-[2px] rounded-full" style={{ background: ribGradient }} />
        <span className="block w-full h-[2px] rounded-full" style={{ background: ribGradient }} />
        <span style={{ backgroundColor: accent }} className="block w-full h-[1.5px]" />
      </div>
    );
  }

  // classic-hubs
  return (
    <div aria-hidden="true" className="relative z-10 w-full space-y-1.5 px-0.5">
      <span
        className="block w-full h-[3px] rounded-full shadow-[0_1.5px_2px_rgba(0,0,0,0.35),inset_0_1px_0.5px_rgba(255,255,255,0.22)]"
        style={{ background: ribGradient }}
      />
      <span
        style={{ backgroundColor: accent }}
        className="block w-full h-[1px] transition-colors"
      />
    </div>
  );
}

/**
 * Clean Minimalist Geometric Polygon Shelf Ledge.
 * Uses pure CSS polygons and subtle centered top-down studio sheen.
 */
function GeometricShelfPlank({ specularPct }: { specularPct: number }) {
  return (
    <div aria-hidden="true" className="relative z-10 w-full">
      {/* Subtle Angled Top Polygon Plane (books rest directly on top of this surface) */}
      <div
        className="h-4 sm:h-5 w-full bg-stone-300/80 dark:bg-[#222227] border-t border-stone-300/90 dark:border-white/[0.08]"
        style={{
          clipPath: "polygon(1.6% 0%, 98.4% 0%, 100% 100%, 0% 100%)",
          backgroundImage: `linear-gradient(90deg, rgba(0,0,0,0.08) 0%, rgba(255,255,255,0.16) ${specularPct}%, rgba(0,0,0,0.08) 100%)`,
        }}
      />
      {/* Crisp Minimalist Front Shelf Fascia Polygon */}
      <div
        className="h-3 sm:h-3.5 w-full rounded-b-[2px] bg-[#D6D2C9] dark:bg-[#19191D] border-x border-b border-stone-300/90 dark:border-white/[0.07] shadow-[0_10px_22px_-6px_rgba(0,0,0,0.38)]"
        style={{
          backgroundImage: `linear-gradient(90deg, rgba(0,0,0,0.08) 0%, rgba(255,248,236,0.12) ${specularPct}%, rgba(0,0,0,0.12) 100%)`,
        }}
      >
        <div className="h-[1px] w-full bg-white/35 dark:bg-white/10" />
      </div>
      {/* Soft Underside Drop Shadow */}
      <div className="h-3 mx-3 bg-gradient-to-b from-black/20 dark:from-black/45 to-transparent pointer-events-none" />
    </div>
  );
}

export function BookShelfDisplay({
  books,
  selectedBookId,
  onSelectBook,
  studioLight = DEFAULT_STUDIO_LIGHT,
}: BookShelfDisplayProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [coverColors, setCoverColors] = useState<Record<string, string>>({});
  const [canScrollUp, setCanScrollUp] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);

  const tiers = useMemo(() => buildBookcaseTiers(books, { maxPerTier: 10, minTiers: 1 }), [books]);

  // Dynamically extract dominant cover colors with colorthief and cache in localStorage
  useEffect(() => {
    let cancelled = false;
    const cachedInitial: Record<string, string> = {};
    books.forEach((book) => {
      if (!book.cover) return;
      const cached = getCachedDominantColor(book.cover);
      if (cached) {
        cachedInitial[book.id] = cached;
        return;
      }
      void extractDominantColor(book.cover).then((hex) => {
        if (cancelled || !hex) return;
        setCoverColors((prev) => (prev[book.id] === hex ? prev : { ...prev, [book.id]: hex }));
      });
    });
    if (Object.keys(cachedInitial).length > 0) {
      queueMicrotask(() => {
        if (!cancelled) {
          setCoverColors((prev) => ({ ...cachedInitial, ...prev }));
        }
      });
    }
    return () => {
      cancelled = true;
    };
  }, [books]);

  const syncScrollBounds = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    setCanScrollUp(el.scrollTop > 8);
    setCanScrollDown(el.scrollTop + el.clientHeight < el.scrollHeight - 8);
  };

  useEffect(() => {
    syncScrollBounds();
  }, [tiers.length]);

  const scrollShelfBy = (deltaY: number) => {
    scrollContainerRef.current?.scrollBy({ top: deltaY, behavior: "smooth" });
  };

  const lightPct = studioLightToPercent(studioLight);
  const shadowRig = computeBookshelfShadowRig(studioLight);

  const bookIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    books.forEach((b, i) => map.set(b.id, i));
    return map;
  }, [books]);

  return (
    <div
      data-testid="realistic-bookshelf"
      data-view-mode="shelf"
      data-shelf-style="geometric"
      data-light-origin="top-center"
      data-light-fixed="true"
      data-light-x={studioLight.x.toFixed(2)}
      data-light-y={studioLight.y.toFixed(2)}
      className="relative rounded-2xl bg-[#F3F2EE] dark:bg-[#121215] border border-stone-200/90 dark:border-stone-800/90 overflow-hidden transition-colors duration-200 select-none"
    >
      {/* Subtle Clean Architectural Drafting Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hero-architectural-grid opacity-45 dark:opacity-35"
      />

      {/* Fixed Top-Center Overhead Studio Light Falloff */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(620px 380px at ${lightPct.leftPct}% 0%, rgba(255, 240, 214, 0.24) 0%, rgba(255, 228, 190, 0.08) 42%, rgba(0, 0, 0, 0) 78%)`,
        }}
      />

      {/* Subtle Overhead Linear Light Bar Accent at Top-Center */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-44 h-[2px] bg-gradient-to-r from-transparent via-amber-200/70 to-transparent shadow-[0_2px_22px_rgba(255,232,190,0.45)]"
      />

      {/* Subtle Vertical Scroll Controls Overlay — Shown Only When Collection Descends to Extra Tiers */}
      {(canScrollUp || canScrollDown) && (
        <div className="absolute right-4 bottom-4 z-30 flex flex-col gap-1.5">
          <button
            type="button"
            data-testid="bookshelf-scroll-up"
            onClick={() => scrollShelfBy(-310)}
            disabled={!canScrollUp}
            aria-label="Scroll bookshelf up"
            className="w-8 h-8 rounded-lg border border-stone-300/90 dark:border-stone-700/90 bg-white/80 dark:bg-[#18181C]/85 backdrop-blur-md flex items-center justify-center text-stone-700 dark:text-stone-200 hover:border-[#141414] dark:hover:border-stone-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            data-testid="bookshelf-scroll-down"
            onClick={() => scrollShelfBy(310)}
            disabled={!canScrollDown}
            aria-label="Scroll bookshelf down"
            className="w-8 h-8 rounded-lg border border-stone-300/90 dark:border-stone-700/90 bg-white/80 dark:bg-[#18181C]/85 backdrop-blur-md flex items-center justify-center text-stone-700 dark:text-stone-200 hover:border-[#141414] dark:hover:border-stone-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Clean Minimalist Geometric Shelf Container */}
      <div
        ref={scrollContainerRef}
        data-testid="bookshelf-scroll-viewport"
        onScroll={syncScrollBounds}
        className="relative z-10 max-h-[560px] sm:max-h-[600px] overflow-y-auto overscroll-contain scroll-smooth px-5 sm:px-10 py-10 sm:py-12"
      >
        <div
          data-testid="vertical-bookcase-tower"
          className="relative mx-auto w-full max-w-[58rem] space-y-10"
        >
          {tiers.map((tier) => (
            <div
              key={tier.tierIndex}
              data-testid={`bookcase-tier-${tier.tierIndex + 1}`}
              className="relative"
            >
              {/* Standing Hardcover Volumes Row — Seated Flush Directly Onto the Shelf Top Surface */}
              <div className="relative z-20 -mb-3 sm:-mb-3.5 px-4 sm:px-8 pt-6 pb-0 min-h-[246px] sm:min-h-[264px] flex items-end justify-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar">
                {tier.items.map((book, localIdx) => {
                  const globalIdx = bookIndexMap.get(book.id) ?? localIdx;
                  const geom = EDITION_GEOMETRY[book.id] || FALLBACK_GEOMETRY;
                  const avgColor = coverColors[book.id] || book.accentColor || "#232328";
                  const palette = deriveSpinePaletteFromColor(avgColor);
                  const leather = getBookLeatherStyle(book.id, globalIdx);
                  const isSelected = book.id === selectedBookId;
                  const itemNormX =
                    tier.items.length > 1 ? (localIdx / (tier.items.length - 1)) * 0.9 - 0.45 : 0;
                  const spinePbrGradient = buildCylindricalSpineLightGradient({
                    orientation: "vertical",
                    lightX: studioLight.x,
                    lightY: studioLight.y,
                    itemX: itemNormX,
                    roughness: leather.pbr.roughness * 0.72,
                  });
                  const castShadow = computeDirectionalCastShadow({
                    lightX: studioLight.x,
                    lightY: studioLight.y,
                    itemX: itemNormX,
                    elevation: isSelected ? 0.45 : 0.15,
                  });

                  const isFlatCloth = leather.spineStyle === "cloth-minimal";
                  const radiusClass = isFlatCloth
                    ? "rounded-t-[2px] rounded-b-[1px]"
                    : "rounded-t-[5px] rounded-b-[1px]";

                  return (
                    <motion.button
                      key={book.id}
                      type="button"
                      layout
                      data-testid={`book-spine-${book.id}`}
                      data-spine-color={palette.bg}
                      data-leather-bound="true"
                      data-leather-style={leather.id}
                      data-spine-style={leather.spineStyle}
                      onClick={() => onSelectBook(book.id)}
                      aria-pressed={isSelected}
                      aria-label={`${book.title} — ${book.author}`}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{
                        opacity: 1,
                        y: 0,
                      }}
                      whileHover={{
                        y: -6,
                      }}
                      whileTap={{ scale: 0.99 }}
                      transition={{
                        duration: 0.26,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      style={{ transformOrigin: "bottom center" }}
                      className={`group relative ${geom.shelfHeight} ${geom.shelfWidth} shrink-0 flex flex-col items-stretch cursor-pointer focus-visible:z-30 ${
                        isSelected ? "z-20" : "z-10"
                      }`}
                    >
                      {/* Animated Crimson Silk Bookmark Ribbon on Selected Volume */}
                      <AnimatePresence>
                        {isSelected && (
                          <motion.span
                            aria-hidden="true"
                            initial={{ scaleY: 0, opacity: 0 }}
                            animate={{ scaleY: 1, opacity: 1 }}
                            exit={{ scaleY: 0, opacity: 0 }}
                            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                            style={{ transformOrigin: "top center" }}
                            className="pointer-events-none absolute -top-2 right-1.5 z-30 w-2 h-6 bg-[#C60000] shadow-md [clip-path:polygon(0_0,100%_0,100%_100%,50%_78%,0_100%)]"
                          />
                        )}
                      </AnimatePresence>

                      {/* Tall Hardcover Spine Body — Flush Crown Cap (No Protruding Pages Above Top) */}
                      <div
                        style={{
                          backgroundColor: palette.bg,
                          borderColor: palette.border,
                          color: palette.textColor,
                          boxShadow: isSelected
                            ? `${castShadow.offsetX}px ${castShadow.offsetY}px ${castShadow.blur}px rgba(0,0,0,${castShadow.opacity}), 0 6px 20px rgba(198,0,0,0.2)`
                            : `${castShadow.offsetX}px ${Math.max(2, Math.round(castShadow.offsetY * 0.45))}px ${castShadow.blur}px rgba(0,0,0,${castShadow.opacity})`,
                        }}
                        className={`relative flex-1 ${radiusClass} border-x border-t flex flex-col items-center justify-between py-3.5 px-1.5 overflow-hidden transition-[box-shadow,border-color] duration-150 ${
                          isSelected ? "ring-2 ring-[#C60000]" : ""
                        }`}
                      >
                        {/* Subtle Flush Top Binding Bevel Highlight */}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-b from-white/25 to-transparent"
                        />

                        {/* Edition-Specific Tactile Binding Texture (Morocco / Saddle / Buckram / Calfskin / Vellum) */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0"
                          style={{
                            backgroundImage: leather.textureUrl,
                            backgroundSize: leather.backgroundSize,
                            mixBlendMode: palette.isLight ? "multiply" : "soft-light",
                            opacity: palette.isLight ? leather.lightOpacity : leather.darkOpacity,
                          }}
                        />

                        {/* Physically-Based Cylindrical Lambert + Schlick Fresnel Specular Shading */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0"
                          style={{
                            background: spinePbrGradient,
                          }}
                        />

                        {/* Hardcover French-Groove Hinges (deeper on leather, crisp edge on buckram) */}
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute inset-y-0 left-[3px] ${
                            isFlatCloth
                              ? "w-[1px] bg-black/18"
                              : "w-[1.5px] bg-gradient-to-r from-black/30 via-white/15 to-transparent"
                          }`}
                        />
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute inset-y-0 right-[3px] ${
                            isFlatCloth
                              ? "w-[1px] bg-black/22"
                              : "w-[1.5px] bg-gradient-to-l from-black/36 via-white/8 to-transparent"
                          }`}
                        />

                        {/* Blind-Tooled Inner Frame (Varied by Edition) */}
                        {leather.spineStyle !== "cloth-minimal" && (
                          <div
                            aria-hidden="true"
                            style={{ borderColor: palette.cornerTint }}
                            className={`pointer-events-none absolute inset-[4px] rounded-[2px] border ${
                              leather.spineStyle === "medallion"
                                ? "border-double opacity-60"
                                : "opacity-45"
                            }`}
                          />
                        )}

                        {/* Top Edition-Specific Spine Tooling */}
                        <SpineTooling
                          style={leather.spineStyle}
                          position="top"
                          ruleColor={palette.ruleColor}
                          isSelected={isSelected}
                        />

                        {/* Vertical Foil-Stamped Editorial Title */}
                        <span
                          className="relative z-10 font-serif text-[11px] sm:text-xs font-medium tracking-wide whitespace-nowrap overflow-hidden text-ellipsis max-h-40 drop-shadow-[0_1px_1px_rgba(0,0,0,0.22)]"
                          style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
                        >
                          {book.title}
                        </span>

                        {/* Bottom Accession Number & Edition-Specific Tooling */}
                        <div className="relative z-10 w-full flex flex-col items-center gap-1.5 px-0.5">
                          <span
                            style={{ color: palette.mutedText }}
                            className="font-mono text-[9px] tabular-nums"
                          >
                            {String(globalIdx + 1).padStart(2, "0")}
                          </span>
                          <SpineTooling
                            style={leather.spineStyle}
                            position="bottom"
                            ruleColor={palette.ruleColor}
                            isSelected={isSelected}
                          />
                        </div>
                      </div>

                      {/* Subtle Grounded Contact Shadow Seated Beneath the Book (Absolute — Zero Gap) */}
                      <span
                        aria-hidden="true"
                        style={{
                          transform: `translateX(${Math.round(shadowRig.bookSurfaceShadowOffsetX * 0.45)}px)`,
                          filter: "blur(2.5px)",
                        }}
                        className="pointer-events-none absolute -bottom-[2px] -left-[4%] -right-[4%] h-1 rounded-full bg-black/65"
                      />
                    </motion.button>
                  );
                })}

                {/* Minimalist Geometric L-Bookend Polygon — Seated Flush on the Exact Same Shelf Plane */}
                {tier.items.length > 0 && (
                  <div aria-hidden="true" className="relative z-10 flex items-end shrink-0 ml-0.5">
                    <div className="h-32 w-2.5 rounded-t-[2px] bg-stone-700 dark:bg-stone-800 border-x border-t border-white/10 shadow-md" />
                    <div className="h-1.5 w-5 -ml-0.5 bg-stone-800 dark:bg-stone-900 rounded-r-[2px] border-t border-white/10" />
                  </div>
                )}
              </div>

              {/* Clean Minimalist Geometric Shelf Plank */}
              <GeometricShelfPlank specularPct={shadowRig.plankSpecularPct} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
