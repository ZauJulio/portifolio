import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { geoGraticule10, geoNaturalEarth1, geoPath } from "d3-geo";
import { ArrowUpRight, Eye, Map as MapIcon, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { feature } from "topojson-client";
import worldAtlasJson from "world-atlas/countries-110m.json";

import type { ThemeMode } from "@/components/design/Header";
import type { Locale } from "@/i18n";
import { formatCompactVisitCount, formatVisitCount } from "@/utils/editorialAnalytics";
import {
  countryDensityToFillOpacity,
  MICROSTATE_ANCHORS,
  resolveCountryAlpha2,
  resolveCountryDisplayName,
} from "@/utils/worldMapDensity";

import type { Feature, FeatureCollection, Geometry } from "geojson";
import type { GeometryCollection, Topology } from "topojson-specification";

interface VisitorWorldMapModalProps {
  open: boolean;
  onClose: () => void;
  locale: Locale;
  theme: ThemeMode;
  totalViews: number;
  countryDensity: Record<string, number>;
}

interface CountryAtlasProps {
  name?: string;
}

interface ProjectedCountry {
  key: string;
  alpha2: string | null;
  atlasName: string;
  d: string;
}

interface ProjectedMicroState {
  code: string;
  name: string;
  cx: number;
  cy: number;
}

const MAP_WIDTH = 960;
const MAP_HEIGHT = 440;
const LEGEND_STEPS = [0.18, 0.36, 0.56, 0.76, 0.96] as const;

interface AtlasBundle {
  countries: ProjectedCountry[];
  microStates: ProjectedMicroState[];
  graticulePath: string;
}

function buildProjectedWorld(): AtlasBundle {
  const topology = worldAtlasJson as unknown as Topology<{
    countries: GeometryCollection<CountryAtlasProps>;
  }>;

  const rawCollection = feature(topology, topology.objects.countries) as FeatureCollection<
    Geometry,
    CountryAtlasProps
  >;

  // Exclude Antarctica ("010") so inhabited continents fill the editorial 960x440 frame cleanly.
  const inhabitedFeatures: Feature<Geometry, CountryAtlasProps>[] = rawCollection.features.filter(
    (item) => String(item.id ?? "").padStart(3, "0") !== "010",
  );

  const inhabitedCollection: FeatureCollection<Geometry, CountryAtlasProps> = {
    type: "FeatureCollection",
    features: inhabitedFeatures,
  };

  const projection = geoNaturalEarth1().fitExtent(
    [
      [18, 16],
      [MAP_WIDTH - 18, MAP_HEIGHT - 16],
    ],
    inhabitedCollection,
  );
  const pathGenerator = geoPath(projection);

  const countries: ProjectedCountry[] = [];
  for (let i = 0; i < inhabitedFeatures.length; i += 1) {
    const item = inhabitedFeatures[i];
    const d = pathGenerator(item);
    if (!d) continue;
    const atlasName = item.properties?.name || "Region";
    const alpha2 = resolveCountryAlpha2(item.id, atlasName);
    countries.push({
      key: `${String(item.id ?? atlasName)}-${i}`,
      alpha2,
      atlasName,
      d,
    });
  }

  const microStates: ProjectedMicroState[] = [];
  for (const anchor of MICROSTATE_ANCHORS) {
    const projected = projection(anchor.coordinates);
    if (!projected) continue;
    microStates.push({
      code: anchor.code,
      name: anchor.name,
      cx: Number(projected[0].toFixed(2)),
      cy: Number(projected[1].toFixed(2)),
    });
  }

  const graticulePath = pathGenerator(geoGraticule10()) || "";

  return { countries, microStates, graticulePath };
}

const WORLD_DATA = buildProjectedWorld();

export function VisitorWorldMapModal({
  open,
  onClose,
  locale,
  theme,
  totalViews,
  countryDensity,
}: VisitorWorldMapModalProps) {
  const { t } = useTranslation();
  const [hoveredCode, setHoveredCode] = useState<{
    alpha2: string | null;
    fallbackName: string;
  } | null>(null);

  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const isDark = theme === "dark";
  const accentFill = isDark ? "#E03E3E" : "#C60000";
  const neutralLandFill = isDark ? "#1F1F24" : "#E5E2DA";
  const landStroke = isDark ? "#0F0F12" : "#F9F8F6";
  const hoverStroke = isDark ? "#E7E5E4" : "#141414";
  const graticuleStroke = isDark ? "rgba(255,255,255,0.06)" : "rgba(20,20,20,0.065)";

  const hoveredLabel = useMemo(() => {
    if (!hoveredCode) return null;
    return resolveCountryDisplayName(hoveredCode.alpha2, hoveredCode.fallbackName, locale);
  }, [hoveredCode, locale]);

  const activeMicroStates = useMemo(
    () => WORLD_DATA.microStates.filter((state) => (countryDensity[state.code] ?? 0) > 0),
    [countryDensity],
  );

  const hasCountryDensity = Object.keys(countryDensity).length > 0;

  return (
    <AnimatePresence>
      {open && (
        <motion.dialog
          open
          aria-modal="true"
          aria-label={t(($) => $.home.worldMap.title)}
          data-testid="home-world-map-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 m-0 max-w-none max-h-none w-full h-full border-0 bg-[#08080A]/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-2xl border border-stone-200 dark:border-stone-800 bg-[#FFFFFF] dark:bg-[#141416] text-[#141414] dark:text-stone-100 shadow-2xl p-5 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 mb-6">
              <div className="max-w-2xl">
                <p className="text-xs font-mono text-[#A30000] dark:text-[#E04F4F] mb-1.5">
                  {t(($) => $.home.worldMap.kicker)}
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-medium tracking-tight text-[#141414] dark:text-stone-50">
                  {t(($) => $.home.worldMap.title)}
                </h2>
                <p className="mt-2 text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                  {t(($) => $.home.worldMap.subtitle)}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div
                  data-testid="home-world-total-views"
                  title={totalViews > 0 ? formatVisitCount(totalViews, locale) : undefined}
                  className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-stone-800 bg-[#F9F8F6] dark:bg-[#18181B] font-mono text-xs tabular-nums text-[#141414] dark:text-stone-200"
                >
                  <Eye
                    className="w-3.5 h-3.5 text-[#A30000] dark:text-[#E04F4F]"
                    aria-hidden="true"
                  />
                  <span>{totalViews > 0 ? formatCompactVisitCount(totalViews, locale) : "—"}</span>
                </div>

                <button
                  type="button"
                  data-testid="close-world-map-modal"
                  onClick={onClose}
                  aria-label={t(($) => $.home.worldMap.closeMapAria)}
                  className="w-9 h-9 rounded-lg border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-400 hover:text-[#141414] dark:hover:text-white hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Cartographic Map Canvas */}
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-[#F9F8F6] dark:bg-[#16161A] overflow-hidden">
              <div className="relative px-2.5 pt-3 pb-1.5 sm:px-5 sm:pt-5">
                <svg
                  viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
                  aria-label={t(($) => $.home.worldMap.ariaLabel)}
                  data-testid="visitor-world-map-svg"
                  className="w-full h-auto block select-none"
                >
                  <path
                    d={WORLD_DATA.graticulePath}
                    fill="none"
                    stroke={graticuleStroke}
                    strokeWidth="0.6"
                  />

                  <g onMouseLeave={() => setHoveredCode(null)}>
                    {WORLD_DATA.countries.map((country) => {
                      const density = country.alpha2 ? countryDensity[country.alpha2] : undefined;
                      const fillOpacity = countryDensityToFillOpacity(density);
                      const isActive = fillOpacity > 0;
                      const isHovered =
                        hoveredCode !== null &&
                        ((country.alpha2 !== null && hoveredCode.alpha2 === country.alpha2) ||
                          hoveredCode.fallbackName === country.atlasName);

                      return (
                        <path
                          key={country.key}
                          d={country.d}
                          data-country={country.alpha2 ?? undefined}
                          data-density={isActive ? "active" : "idle"}
                          fill={isActive ? accentFill : neutralLandFill}
                          fillOpacity={isActive ? fillOpacity : 1}
                          stroke={isHovered ? hoverStroke : landStroke}
                          strokeWidth={isHovered ? 1.15 : 0.6}
                          vectorEffect="non-scaling-stroke"
                          className="transition-[fill-opacity,stroke] duration-200"
                          onMouseEnter={() =>
                            setHoveredCode({
                              alpha2: country.alpha2,
                              fallbackName: country.atlasName,
                            })
                          }
                        />
                      );
                    })}
                  </g>

                  {activeMicroStates.length > 0 && (
                    <g>
                      {activeMicroStates.map((state) => {
                        const fillOpacity = countryDensityToFillOpacity(countryDensity[state.code]);
                        const isHovered = hoveredCode?.alpha2 === state.code;
                        return (
                          <circle
                            key={state.code}
                            cx={state.cx}
                            cy={state.cy}
                            r={isHovered ? 4.4 : 3.4}
                            data-country={state.code}
                            data-density="active"
                            fill={accentFill}
                            fillOpacity={fillOpacity}
                            stroke={isHovered ? hoverStroke : landStroke}
                            strokeWidth={isHovered ? 1.1 : 0.75}
                            className="transition-all duration-200"
                            onMouseEnter={() =>
                              setHoveredCode({ alpha2: state.code, fallbackName: state.name })
                            }
                          />
                        );
                      })}
                    </g>
                  )}
                </svg>
              </div>

              {/* Footer bar: hovered country name (no numbers!) + opacity ramp */}
              <div className="px-4 sm:px-5 py-3 border-t border-stone-200/80 dark:border-stone-800/80 flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-stone-500 dark:text-stone-400">
                <div className="min-h-[1rem] flex items-center">
                  {hoveredLabel ? (
                    <span
                      data-testid="world-map-hover-country"
                      className="text-[#141414] dark:text-stone-200 font-medium"
                    >
                      {hoveredLabel}
                    </span>
                  ) : (
                    <span>
                      {hasCountryDensity
                        ? t(($) => $.home.worldMap.hoverHint)
                        : t(($) => $.home.worldMap.awaitingHint)}
                    </span>
                  )}
                </div>

                <div
                  className="flex items-center gap-2"
                  aria-label={t(($) => $.home.worldMap.legendAria)}
                >
                  <span>{t(($) => $.home.worldMap.densityLow)}</span>
                  <span className="inline-flex items-center gap-1" aria-hidden="true">
                    <span
                      className="w-3.5 h-2.5 rounded-[2px] border border-stone-300/60 dark:border-stone-700/70"
                      style={{ backgroundColor: neutralLandFill }}
                    />
                    {LEGEND_STEPS.map((opacity) => (
                      <span
                        key={opacity}
                        className="w-3.5 h-2.5 rounded-[2px]"
                        style={{ backgroundColor: accentFill, opacity }}
                      />
                    ))}
                  </span>
                  <span>{t(($) => $.home.worldMap.densityHigh)}</span>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.dialog>
      )}
    </AnimatePresence>
  );
}

interface VisitorWorldMinimapProps {
  locale: Locale;
  theme: ThemeMode;
  totalViews: number;
  countryDensity: Record<string, number>;
  onOpenModal?: () => void;
  onMouseEnter?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onMouseLeave?: () => void;
}

export function VisitorWorldMinimap({
  locale,
  theme,
  totalViews,
  countryDensity,
  onOpenModal,
  onMouseEnter,
  onMouseLeave,
}: VisitorWorldMinimapProps) {
  const { t } = useTranslation();

  const isDark = theme === "dark";
  const accentFill = isDark ? "#E03E3E" : "#C60000";
  const neutralLandFill = isDark ? "#232329" : "#E5E2DA";
  const landStroke = isDark ? "#111114" : "#F9F8F6";
  const graticuleStroke = isDark ? "rgba(255,255,255,0.05)" : "rgba(20,20,20,0.055)";

  const activeMicroStates = useMemo(
    () => WORLD_DATA.microStates.filter((state) => (countryDensity[state.code] ?? 0) > 0),
    [countryDensity],
  );

  return (
    <button
      type="button"
      data-testid="visitor-world-minimap"
      onClick={onOpenModal}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      aria-label={t(($) => $.home.worldMap.openMapAria)}
      title={totalViews > 0 ? formatVisitCount(totalViews, locale) : undefined}
      className="group block w-full text-left rounded-xl border border-stone-200/90 dark:border-stone-800/90 bg-white/94 dark:bg-[#141416]/90 hover:border-[#141414] dark:hover:border-stone-500 shadow-xs overflow-hidden transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
    >
      {/* Compact Header */}
      <div className="px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <MapIcon
            className="w-3.5 h-3.5 shrink-0 text-[#A30000] dark:text-[#E04F4F] animate-pulse motion-reduce:animate-none"
            aria-hidden="true"
          />
          <span className="text-xs font-medium text-[#141414] dark:text-stone-100 truncate">
            {t(($) => $.home.worldMap.title)}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0 text-xs font-mono tabular-nums text-stone-600 dark:text-stone-300">
          <span
            data-testid="links-minimap-total-views"
            className="inline-flex items-center gap-1.5"
          >
            <Eye className="w-3.5 h-3.5 text-[#A30000] dark:text-[#E04F4F]" aria-hidden="true" />
            <span>{totalViews > 0 ? formatCompactVisitCount(totalViews, locale) : "—"}</span>
          </span>
          <ArrowUpRight
            className="w-3.5 h-3.5 text-stone-400 group-hover:text-[#A30000] dark:group-hover:text-[#F87171] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Inset Choropleth Minimap Canvas */}
      <div className="px-3 py-2.5 bg-[#F9F8F6] dark:bg-[#16161A] border-y border-stone-200/75 dark:border-stone-800/80">
        <svg
          viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
          aria-label={t(($) => $.home.worldMap.ariaLabel)}
          data-testid="visitor-world-minimap-svg"
          className="w-full h-auto block select-none"
        >
          <path
            d={WORLD_DATA.graticulePath}
            fill="none"
            stroke={graticuleStroke}
            strokeWidth="0.65"
          />
          <g>
            {WORLD_DATA.countries.map((country) => {
              const density = country.alpha2 ? countryDensity[country.alpha2] : undefined;
              const fillOpacity = countryDensityToFillOpacity(density);
              const isActive = fillOpacity > 0;
              return (
                <path
                  key={country.key}
                  d={country.d}
                  data-country={country.alpha2 ?? undefined}
                  data-density={isActive ? "active" : "idle"}
                  fill={isActive ? accentFill : neutralLandFill}
                  fillOpacity={isActive ? fillOpacity : 1}
                  stroke={landStroke}
                  strokeWidth="0.6"
                  vectorEffect="non-scaling-stroke"
                />
              );
            })}
          </g>
          {activeMicroStates.length > 0 && (
            <g>
              {activeMicroStates.map((state) => (
                <circle
                  key={state.code}
                  cx={state.cx}
                  cy={state.cy}
                  r={4.2}
                  data-country={state.code}
                  data-density="active"
                  fill={accentFill}
                  fillOpacity={countryDensityToFillOpacity(countryDensity[state.code])}
                  stroke={landStroke}
                  strokeWidth="0.8"
                />
              ))}
            </g>
          )}
        </svg>
      </div>

      {/* Compact Density Opacity Legend */}
      <div className="px-4 py-2 flex items-center justify-between gap-2 text-[11px] font-mono text-stone-500 dark:text-stone-400">
        <span>{t(($) => $.home.worldMap.kicker)}</span>
        <span
          className="inline-flex items-center gap-1.5"
          aria-label={t(($) => $.home.worldMap.legendAria)}
        >
          <span>{t(($) => $.home.worldMap.densityLow)}</span>
          <span className="inline-flex items-center gap-0.5" aria-hidden="true">
            <span
              className="w-2.5 h-2 rounded-[2px] border border-stone-300/60 dark:border-stone-700/70"
              style={{ backgroundColor: neutralLandFill }}
            />
            {LEGEND_STEPS.map((opacity) => (
              <span
                key={opacity}
                className="w-2.5 h-2 rounded-[2px]"
                style={{ backgroundColor: accentFill, opacity }}
              />
            ))}
          </span>
          <span>{t(($) => $.home.worldMap.densityHigh)}</span>
        </span>
      </div>
    </button>
  );
}
