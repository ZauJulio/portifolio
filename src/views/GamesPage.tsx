import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import enGamesJson from "@content/games/en/games.json";
import ptBRGamesJson from "@content/games/pt-BR/games.json";
import { MdxRender, type ReviewMeta } from "@indago/hyper-down";
import { ArrowUpRight, BookOpen, LayoutGrid, Play, Square, Star, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { SmartImage } from "@/components/design/SmartImage";
import { PlatformBrandLogo, type PlatformBrandId } from "@/components/icons/PlatformBrandLogos";
import { mdxComponents } from "@/components/mdx/mdx-components";
import type { Locale } from "@/i18n";
import { getReviewContent } from "@/pages/reviews/data";
import { formatPlatformLabel } from "@/utils/dateFormat";
import { getThumbnailSrc } from "@/utils/thumbnailUrl";
import { extractYouTubeVideoId, getYouTubePosterUrl } from "@/utils/youtube";

import type { Game } from "@indago/hyper-json";

interface GamesPageProps {
  locale: Locale;
  reviews?: ReviewMeta[];
  initialGameId?: string;
}

interface PlatformBrandConfig {
  id: PlatformBrandId;
  name: string;
  shortName: string;
  filterPlatform: "PS2" | "Xbox" | "PC" | "all";
  activeIconClass: string;
  activePillClass: string;
}

const PLATFORM_BRANDS: PlatformBrandConfig[] = [
  {
    id: "sony",
    name: "PlayStation",
    shortName: "PlayStation",
    filterPlatform: "PS2",
    activeIconClass: "text-blue-600 dark:text-sky-400",
    activePillClass:
      "bg-white dark:bg-[#1E2028] text-[#141414] dark:text-white border-blue-500/45 shadow-sm",
  },
  {
    id: "xbox",
    name: "Xbox",
    shortName: "Xbox",
    filterPlatform: "Xbox",
    activeIconClass: "text-emerald-600 dark:text-emerald-400",
    activePillClass:
      "bg-white dark:bg-[#1A2420] text-[#141414] dark:text-white border-emerald-500/45 shadow-sm",
  },
  {
    id: "nintendo",
    name: "Nintendo",
    shortName: "Nintendo",
    filterPlatform: "all",
    activeIconClass: "text-[#C60000] dark:text-[#FF4552]",
    activePillClass:
      "bg-white dark:bg-[#261A1C] text-[#141414] dark:text-white border-[#C60000]/45 shadow-sm",
  },
  {
    id: "pc",
    name: "PC",
    shortName: "PC",
    filterPlatform: "PC",
    activeIconClass: "text-amber-600 dark:text-amber-300",
    activePillClass:
      "bg-white dark:bg-[#242018] text-[#141414] dark:text-white border-amber-500/45 shadow-sm",
  },
];

export function GamesPage({ locale, reviews = [], initialGameId }: GamesPageProps) {
  const { t } = useTranslation();
  const canonical = locale === "pt" ? "pt-BR" : "en";
  const games: Game[] = useMemo(
    () => (locale === "pt" ? ptBRGamesJson.items : enGamesJson.items),
    [locale],
  );
  const [activeSelection, setActiveSelection] = useState<"all" | PlatformBrandId>("all");
  const [selectedId, setSelectedId] = useState<string>(initialGameId || "undertale");
  const [reviewOpen, setReviewOpen] = useState(false);
  const [playingTrailerId, setPlayingTrailerId] = useState<string | null>(null);

  const isFullRoom = activeSelection === "all";

  const platformFilter = useMemo(() => {
    if (activeSelection === "all") return "all";
    const brand = PLATFORM_BRANDS.find((b) => b.id === activeSelection);
    return brand?.filterPlatform || "all";
  }, [activeSelection]);

  const filtered = useMemo(() => {
    if (platformFilter === "all") return games;
    return games.filter((g) => g.platform === platformFilter);
  }, [games, platformFilter]);

  const selectedGame: Game = games.find((g) => g.id === selectedId) || filtered[0] || games[0];

  const opticalDiscs = filtered.filter((g) => g.platform === "Xbox" || g.platform === "PS2");
  const cartridges = filtered.filter((g) => g.platform === "PC");

  const linkedReview = useMemo(
    () => reviews.find((r) => r.type === "game" && r.subjectId === selectedGame.id),
    [reviews, selectedGame.id],
  );

  const trailerLink = useMemo(
    () => selectedGame.links?.find((link) => link.platform === "youtube") ?? null,
    [selectedGame.links],
  );
  const trailerVideoId = useMemo(() => extractYouTubeVideoId(trailerLink?.url), [trailerLink?.url]);
  const isTrailerPlaying = Boolean(trailerVideoId && playingTrailerId === selectedGame.id);

  const statusLabel = (st: Game["status"]) => {
    if (st === "completed") return t(($) => $.games.statusCompleted);
    if (st === "playing") return t(($) => $.games.statusPlaying);
    return t(($) => $.games.statusBacklog);
  };

  const selectGame = (id: string) => {
    setSelectedId(id);
    setPlayingTrailerId(null);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const activateBrand = (brand: PlatformBrandConfig) => {
    const nextSelection = activeSelection === brand.id ? "all" : brand.id;
    setActiveSelection(nextSelection);
    const nextFilter = nextSelection === "all" ? "all" : brand.filterPlatform;
    const pool = nextFilter === "all" ? games : games.filter((g) => g.platform === nextFilter);
    if (pool.length > 0 && !pool.some((g) => g.id === selectedId)) {
      setSelectedId(pool[0].id);
      setPlayingTrailerId(null);
    }
  };

  return (
    <div className="bg-[#F6F4EF] dark:bg-[#101011] text-[#141414] dark:text-stone-100 min-h-screen pb-20 transition-colors duration-200">
      {/* Game Room Header + Responsive Platform Switcher */}
      <section className="border-b border-stone-200/90 dark:border-stone-800/90 bg-[#FFFFFF] dark:bg-[#141416]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 sm:py-9 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="text-xs font-mono text-[#A30000] dark:text-[#E04F4F] mb-2">
              {t(($) => $.games.kicker)}
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-medium tracking-tight text-[#141414] dark:text-white">
              {t(($) => $.games.title)}
            </h1>
          </div>

          {/* Ground-Up Responsive Platform Switcher (2-row tactile grid on mobile, sleek segmented rail on desktop) */}
          <fieldset
            aria-label={t(($) => $.games.filterAria)}
            data-testid="platform-logos-panel"
            data-full-room={isFullRoom ? "true" : "false"}
            className="m-0 w-full lg:w-auto p-1.5 rounded-2xl bg-[#EFECE5] dark:bg-[#0B0B0D] border border-stone-200/90 dark:border-stone-800"
          >
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-1.5">
              <button
                type="button"
                data-testid="platform-full-room"
                aria-pressed={isFullRoom}
                onClick={() => setActiveSelection("all")}
                className={`col-span-2 sm:col-span-1 min-h-[44px] sm:min-h-[40px] px-4 rounded-xl inline-flex items-center justify-center gap-2 text-xs font-medium tracking-wide border transition-all cursor-pointer ${
                  isFullRoom
                    ? "bg-[#C60000] border-[#C60000] text-white shadow-[0_6px_18px_-4px_rgba(198,0,0,0.45)]"
                    : "bg-transparent border-transparent text-stone-600 dark:text-stone-400 hover:bg-white/70 dark:hover:bg-stone-800/70 hover:text-[#141414] dark:hover:text-white"
                }`}
              >
                <LayoutGrid className="w-4 h-4 shrink-0" />
                <span>{t(($) => $.common.all)}</span>
              </button>

              <span
                aria-hidden="true"
                className="hidden sm:block w-px h-5 bg-stone-300 dark:bg-stone-800 mx-0.5 shrink-0"
              />

              {PLATFORM_BRANDS.map((brand) => {
                const isSelected = activeSelection === brand.id;
                return (
                  <button
                    key={brand.id}
                    type="button"
                    data-testid={`platform-logo-${brand.id}`}
                    data-colored={isFullRoom || isSelected ? "true" : "false"}
                    aria-pressed={isSelected}
                    aria-label={brand.name}
                    title={brand.name}
                    onClick={() => activateBrand(brand)}
                    className={`min-h-[44px] sm:min-h-[40px] px-3.5 rounded-xl inline-flex items-center justify-center gap-2 text-xs font-medium border transition-all cursor-pointer ${
                      isSelected
                        ? brand.activePillClass
                        : "bg-transparent border-transparent text-stone-600 dark:text-stone-400 hover:bg-white/70 dark:hover:bg-stone-800/70 hover:text-[#141414] dark:hover:text-stone-100"
                    }`}
                  >
                    <PlatformBrandLogo
                      brand={brand.id}
                      className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                        isSelected ? brand.activeIconClass : "text-stone-500 dark:text-stone-400"
                      }`}
                    />
                    <span className="truncate">{brand.shortName}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>
      </section>

      {/* Main Console Bench: Studio CRT Monitor (8 cols) + YouTube Trailer Mini-Player (4 cols) */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-8 sm:pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
          {/* Left: Expanded Focused Game Display (8 columns) */}
          <div
            data-testid="game-room-monitor"
            className="lg:col-span-8 rounded-2xl bg-[#FFFFFF] dark:bg-[#19191B] border border-stone-200 dark:border-stone-800 p-6 sm:p-8 lg:p-9 flex flex-col justify-between shadow-xs dark:shadow-none"
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-7 items-center">
              {/* Larger PVM Bezel Frame */}
              <div className="md:col-span-5">
                <div className="rounded-xl bg-[#18181B] dark:bg-[#0B0B0C] p-3.5 border-2 border-stone-300 dark:border-stone-700/80 shadow-xl">
                  <div className="aspect-[3/4] rounded-md overflow-hidden relative bg-black">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={selectedGame.id}
                        initial={{ opacity: 0.25, scale: 1.03 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0.25 }}
                        transition={{ duration: 0.22 }}
                        className="w-full h-full"
                      >
                        <SmartImage
                          src={selectedGame.cover}
                          alt={selectedGame.title}
                          fallbackTitle={selectedGame.title}
                          darkFallback
                          className="w-full h-full object-cover"
                          loading="eager"
                        />
                      </motion.div>
                    </AnimatePresence>
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 pointer-events-none opacity-20"
                      style={{
                        backgroundImage:
                          "repeating-linear-gradient(to bottom, transparent 0px, transparent 2px, rgba(0,0,0,0.45) 3px)",
                      }}
                    />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-[10px] font-mono text-stone-300 dark:text-stone-400 px-1">
                    <span>CH-01 · {selectedGame.platform.toUpperCase()}</span>
                    <span className="text-[#F87171]">RGB IN</span>
                  </div>
                </div>
              </div>

              {/* Expanded Game Metadata & Verdict */}
              <div className="md:col-span-7 flex flex-col justify-between h-full py-1">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-stone-500 dark:text-stone-400">
                    <span className="text-[#A30000] dark:text-[#E04F4F] font-semibold">
                      {selectedGame.platform}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedGame.genre}</span>
                    <span aria-hidden="true">·</span>
                    <span>{statusLabel(selectedGame.status)}</span>
                    {selectedGame.rating && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-[#141414] dark:text-white font-semibold tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-[#C60000] text-[#C60000]" />
                          {selectedGame.rating.toFixed(1)}
                        </span>
                      </>
                    )}
                  </div>

                  <h2 className="mt-3.5 font-serif text-3xl sm:text-4xl lg:text-[2.65rem] font-medium text-[#141414] dark:text-white leading-[1.08]">
                    {selectedGame.title}
                  </h2>

                  <p className="mt-4 text-sm sm:text-base lg:text-[17px] leading-relaxed text-stone-600 dark:text-stone-300">
                    {selectedGame.description}
                  </p>
                </div>

                <div className="mt-8 pt-5 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center gap-2.5">
                  {linkedReview && (
                    <button
                      type="button"
                      onClick={() => setReviewOpen(true)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C60000] hover:bg-[#A30000] text-white text-xs font-medium transition-colors cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>{t(($) => $.games.readReview)}</span>
                    </button>
                  )}

                  {selectedGame.links?.map((link) => (
                    <a
                      key={link.platform + (link.label || "")}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-stone-300 dark:border-stone-700 text-xs font-medium text-stone-700 dark:text-stone-300 hover:border-[#141414] dark:hover:border-stone-400 hover:text-[#141414] dark:hover:text-white transition-colors"
                    >
                      <span>{link.label || formatPlatformLabel(link.platform, locale)}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right: YouTube Trailer Mini-Player Card (4 columns) */}
          <div
            data-testid="game-trailer-player"
            className="lg:col-span-4 rounded-2xl bg-[#FFFFFF] dark:bg-[#141417] border border-stone-200 dark:border-stone-800 p-5 flex flex-col justify-between shadow-xs dark:shadow-xl"
          >
            <div>
              <div className="flex items-start justify-between gap-2 pb-3.5 border-b border-stone-200 dark:border-stone-800">
                <div className="min-w-0">
                  <p className="text-xs font-mono text-[#A30000] dark:text-[#E04F4F]">
                    {locale === "pt" ? "TRAILER NO YOUTUBE" : "YOUTUBE TRAILER"}
                  </p>
                  <p className="text-sm font-medium text-[#141414] dark:text-white mt-0.5 truncate">
                    {selectedGame.title}
                  </p>
                </div>
                {trailerLink && (
                  <a
                    href={trailerLink.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${selectedGame.title} — YouTube`}
                    className="w-8 h-8 rounded-lg border border-stone-300 dark:border-stone-700/80 text-stone-600 dark:text-stone-300 hover:text-[#141414] dark:hover:text-white hover:border-[#141414] dark:hover:border-stone-500 inline-flex items-center justify-center shrink-0 transition-colors"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                )}
              </div>

              {/* 16:9 Mini-Player Viewport */}
              <div className="mt-4 aspect-video w-full rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-black relative shadow-inner">
                {trailerVideoId ? (
                  isTrailerPlaying ? (
                    <iframe
                      key={trailerVideoId}
                      data-testid="game-trailer-iframe"
                      src={`https://www.youtube.com/embed/${trailerVideoId}?autoplay=1&rel=0`}
                      title={`${selectedGame.title} — Trailer`}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <button
                      type="button"
                      data-testid="game-trailer-play"
                      onClick={() => setPlayingTrailerId(selectedGame.id)}
                      aria-label={
                        locale === "pt"
                          ? `Reproduzir trailer de ${selectedGame.title}`
                          : `Play ${selectedGame.title} trailer`
                      }
                      className="group relative w-full h-full block cursor-pointer text-left"
                    >
                      <SmartImage
                        src={getYouTubePosterUrl(trailerVideoId)}
                        alt={`${selectedGame.title} trailer`}
                        fallbackTitle={selectedGame.title}
                        darkFallback
                        loading="eager"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/10 group-hover:via-black/35 transition-colors" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="w-13 h-13 rounded-full bg-[#C60000]/95 group-hover:bg-[#E01111] group-hover:scale-105 text-white shadow-[0_8px_28px_rgba(198,0,0,0.45)] flex items-center justify-center transition-all">
                          <Play className="w-5 h-5 fill-current ml-0.5" />
                        </span>
                      </div>
                      <span className="absolute bottom-2.5 left-3 right-3 text-[11px] font-mono text-stone-100 truncate">
                        {locale === "pt" ? "Clique para assistir aqui" : "Click to play inline"}
                      </span>
                    </button>
                  )
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs font-mono text-stone-400 p-4 text-center">
                    {locale === "pt" ? "Trailer indisponível" : "Trailer unavailable"}
                  </div>
                )}
              </div>
            </div>

            {/* Compact Transport Footer */}
            <div className="mt-4 pt-3.5 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between gap-3">
              <span className="text-[11px] font-mono text-stone-500 dark:text-stone-400 truncate">
                {selectedGame.platform} · {selectedGame.genre}
              </span>
              {trailerVideoId && (
                <button
                  type="button"
                  onClick={() => setPlayingTrailerId(isTrailerPlaying ? null : selectedGame.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 hover:border-[#141414] dark:hover:border-stone-500 text-xs font-medium text-[#141414] dark:text-stone-200 hover:text-[#A30000] dark:hover:text-white transition-colors cursor-pointer shrink-0"
                >
                  {isTrailerPlaying ? (
                    <>
                      <Square className="w-3 h-3 fill-current text-[#C60000] dark:text-[#E04F4F]" />
                      <span>{locale === "pt" ? "Parar" : "Stop"}</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3 h-3 fill-current text-[#C60000] dark:text-[#E04F4F]" />
                      <span>{locale === "pt" ? "Assistir" : "Play"}</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Shelf 1: Optical Disc Archive */}
      {opticalDiscs.length > 0 && (
        <section className="max-w-7xl mx-auto px-5 sm:px-8 mt-14">
          <div className="flex items-end justify-between pb-4 border-b border-stone-200 dark:border-stone-800">
            <div>
              <p className="text-xs font-mono text-[#A30000] dark:text-[#E04F4F]">
                {t(($) => $.games.shelf1Kicker)}
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#141414] dark:text-white mt-1">
                {t(($) => $.games.shelf1Title)}
              </h2>
            </div>
            <span className="text-xs font-mono text-stone-500 tabular-nums">
              {opticalDiscs.length}{" "}
              {opticalDiscs.length === 1
                ? locale === "pt"
                  ? "disco"
                  : "disc"
                : t(($) => $.games.discsUnit)}
            </span>
          </div>

          <div className="mt-6 p-5 sm:p-6 rounded-2xl bg-[#FFFFFF] dark:bg-[#161618] border border-stone-200 dark:border-stone-800 border-b-4 border-b-stone-300 dark:border-b-stone-700 shadow-xs dark:shadow-none">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-5">
              {opticalDiscs.map((game) => {
                const active = game.id === selectedGame.id;
                const isPs2 = game.platform === "PS2";
                return (
                  <button
                    key={game.id}
                    type="button"
                    data-testid={`game-dvd-${game.id}`}
                    onClick={() => selectGame(game.id)}
                    aria-pressed={active}
                    className={`group text-left flex flex-col cursor-pointer transition-transform duration-200 ${
                      active ? "-translate-y-2" : "hover:-translate-y-1"
                    }`}
                  >
                    <div
                      className={`rounded-md overflow-hidden border bg-stone-900 shadow-md ${
                        active
                          ? "border-[#C60000] ring-2 ring-[#C60000]/40"
                          : "border-stone-300 dark:border-stone-700"
                      }`}
                    >
                      <div
                        className={`px-2 py-1 text-[9px] font-mono tracking-wider flex items-center justify-between ${
                          isPs2 ? "bg-[#1D283A] text-stone-100" : "bg-[#1D3224] text-emerald-100"
                        }`}
                      >
                        <span>{game.platform}</span>
                        <span>DISC</span>
                      </div>
                      <div className="aspect-[3/4] overflow-hidden relative">
                        <SmartImage
                          src={getThumbnailSrc(game.cover)}
                          alt={game.title}
                          fallbackTitle={game.title}
                          darkFallback
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </div>
                    </div>
                    <p
                      className={`mt-2.5 text-xs font-medium leading-snug line-clamp-2 ${
                        active
                          ? "text-[#A30000] dark:text-white"
                          : "text-[#141414] dark:text-stone-300"
                      }`}
                    >
                      {game.title}
                    </p>
                    <p className="text-[11px] font-mono text-stone-500 mt-0.5 tabular-nums">
                      {game.rating ? `${game.rating.toFixed(1)} ★` : statusLabel(game.status)}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Shelf 2: Cartridges & Tapes (PC / Indie Classics) */}
      {cartridges.length > 0 && (
        <section className="max-w-7xl mx-auto px-5 sm:px-8 mt-12">
          <div className="flex items-end justify-between pb-4 border-b border-stone-200 dark:border-stone-800">
            <div>
              <p className="text-xs font-mono text-[#A30000] dark:text-[#E04F4F]">
                {t(($) => $.games.shelf2Kicker)}
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#141414] dark:text-white mt-1">
                {t(($) => $.games.shelf2Title)}
              </h2>
            </div>
            <span className="text-xs font-mono text-stone-500 tabular-nums">
              {cartridges.length} {t(($) => $.games.tapesUnit)}
            </span>
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {cartridges.map((game) => {
              const active = game.id === selectedGame.id;
              return (
                <button
                  key={game.id}
                  type="button"
                  data-testid={`game-cart-${game.id}`}
                  onClick={() => selectGame(game.id)}
                  aria-label={game.title}
                  aria-pressed={active}
                  className={`group text-left rounded-t-2xl rounded-b-md bg-[#FFFFFF] dark:bg-[#232327] border p-4 transition-all cursor-pointer shadow-xs dark:shadow-none ${
                    active
                      ? "border-[#C60000] ring-2 ring-[#C60000]/30 -translate-y-1"
                      : "border-stone-200 dark:border-stone-700 hover:border-stone-400 dark:hover:border-stone-500"
                  }`}
                >
                  <div className="flex items-center justify-between mb-3 px-1">
                    <div className="flex gap-1" aria-hidden="true">
                      <span className="w-6 h-1 rounded-full bg-stone-300 dark:bg-stone-600" />
                      <span className="w-6 h-1 rounded-full bg-stone-300 dark:bg-stone-600" />
                      <span className="w-6 h-1 rounded-full bg-stone-300 dark:bg-stone-600" />
                    </div>
                    <span className="text-[10px] font-mono text-stone-500 dark:text-stone-400">
                      CART · {game.platform}
                    </span>
                  </div>

                  <div className="rounded-lg overflow-hidden border border-stone-200 dark:border-stone-800 bg-[#FAF8F4] dark:bg-[#121214] grid grid-cols-12 items-center">
                    <div className="col-span-4 aspect-square bg-stone-900">
                      <SmartImage
                        src={getThumbnailSrc(game.cover)}
                        alt={game.title}
                        fallbackTitle={game.title}
                        darkFallback
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="col-span-8 p-3.5">
                      <p className="text-[10px] font-mono text-[#A30000] dark:text-[#E04F4F]">
                        {game.genre}
                      </p>
                      <h3 className="font-serif text-base font-medium text-[#141414] dark:text-white line-clamp-1 mt-0.5">
                        {game.title}
                      </h3>
                      <p className="text-xs text-stone-600 dark:text-stone-400 line-clamp-2 mt-1">
                        {game.description}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Full Game Review Modal */}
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
              className="max-w-2xl w-full max-h-[85vh] overflow-y-auto rounded-2xl bg-[#FFFFFF] dark:bg-[#18181A] border border-stone-200 dark:border-stone-700 p-6 sm:p-10 shadow-2xl text-[#141414] dark:text-stone-200"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-stone-200 dark:border-stone-800">
                <div>
                  <p className="text-xs font-mono text-[#A30000] dark:text-[#E04F4F]">
                    {t(($) => $.games.reviewHeader)}
                  </p>
                  <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-medium text-[#141414] dark:text-white">
                    {linkedReview.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setReviewOpen(false)}
                  aria-label={t(($) => $.games.closeReview)}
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
