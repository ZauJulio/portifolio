import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, BookOpen, Star, X } from 'lucide-react';
import { MdxRender } from '@indago/hyper-down';
import {
  formatPlatformLabel,
  getGames,
  type GameItem,
  type Locale,
  type ReviewItem,
} from '@/lib/cmsAdapter';
import { mdxComponents } from '@/components/mdx/mdx-components';
import { getReviewContent } from '@/pages/reviews/data';
import { SmartImage } from '@/components/design/SmartImage';
import { PlatformBrandLogo, type PlatformBrandId } from '@/components/design/PlatformBrandLogos';
import { useT } from '@/i18n/v2Translations';

interface GamesPageProps {
  locale: Locale;
  reviews?: ReviewItem[];
  initialGameId?: string;
}

interface PlatformBrandConfig {
  id: PlatformBrandId;
  name: string;
  filterPlatform: 'PS2' | 'Xbox' | 'PC' | 'all';
  activeCardClass: string;
  activeLogoClass: string;
}

const PLATFORM_BRANDS: PlatformBrandConfig[] = [
  {
    id: 'sony',
    name: 'Sony',
    filterPlatform: 'PS2',
    activeCardClass:
      'border-sky-400/70 bg-[#121824] shadow-[0_12px_32px_rgba(56,189,248,0.14)]',
    activeLogoClass: 'text-sky-400',
  },
  {
    id: 'xbox',
    name: 'Xbox',
    filterPlatform: 'Xbox',
    activeCardClass:
      'border-emerald-400/70 bg-[#111D16] shadow-[0_12px_32px_rgba(52,211,153,0.14)]',
    activeLogoClass: 'text-emerald-400',
  },
  {
    id: 'nintendo',
    name: 'Nintendo',
    filterPlatform: 'all',
    activeCardClass:
      'border-[#E60012]/75 bg-[#1F1114] shadow-[0_12px_32px_rgba(230,0,18,0.15)]',
    activeLogoClass: 'text-[#FF4552]',
  },
  {
    id: 'pc',
    name: 'PC',
    filterPlatform: 'PC',
    activeCardClass:
      'border-amber-400/65 bg-[#1C1712] shadow-[0_12px_32px_rgba(251,191,36,0.12)]',
    activeLogoClass: 'text-amber-300',
  },
];

export function GamesPage({ locale, reviews = [], initialGameId }: GamesPageProps) {
  const t = useT(locale);
  const canonical = locale === 'pt' ? 'pt-BR' : 'en';
  const games = useMemo(() => getGames(locale), [locale]);
  const [activeSelection, setActiveSelection] = useState<'all' | PlatformBrandId>('all');
  const [selectedId, setSelectedId] = useState<string>(initialGameId || 'undertale');
  const [reviewOpen, setReviewOpen] = useState(false);

  const isFullRoom = activeSelection === 'all';

  const platformFilter = useMemo(() => {
    if (activeSelection === 'all') return 'all';
    const brand = PLATFORM_BRANDS.find((b) => b.id === activeSelection);
    return brand?.filterPlatform || 'all';
  }, [activeSelection]);

  const filtered = useMemo(() => {
    if (platformFilter === 'all') return games;
    return games.filter((g) => g.platform === platformFilter);
  }, [games, platformFilter]);

  const selectedGame: GameItem =
    games.find((g) => g.id === selectedId) || filtered[0] || games[0];

  const opticalDiscs = filtered.filter((g) => g.platform === 'Xbox' || g.platform === 'PS2');
  const cartridges = filtered.filter((g) => g.platform === 'PC');

  const linkedReview = useMemo(
    () => reviews.find((r) => r.type === 'game' && r.subjectId === selectedGame.id),
    [reviews, selectedGame.id]
  );

  const statusLabel = (st: string) => {
    if (st === 'completed') return t.games.statusCompleted;
    if (st === 'playing') return t.games.statusPlaying;
    return t.games.statusBacklog;
  };

  const selectGame = (id: string) => {
    setSelectedId(id);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const activateBrand = (brand: PlatformBrandConfig) => {
    const nextSelection = activeSelection === brand.id ? 'all' : brand.id;
    setActiveSelection(nextSelection);
    const nextFilter =
      nextSelection === 'all' ? 'all' : brand.filterPlatform;
    const pool = nextFilter === 'all' ? games : games.filter((g) => g.platform === nextFilter);
    if (pool.length > 0 && !pool.some((g) => g.id === selectedId)) {
      setSelectedId(pool[0].id);
    }
  };

  return (
    <div className="bg-[#101011] text-stone-100 min-h-screen pb-20">
      {/* Game Room Header */}
      <section className="border-b border-stone-800/90 bg-[#141416]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10">
          <div>
            <p className="text-xs font-mono text-[#E04F4F] mb-2">{t.games.kicker}</p>
            <h1 className="font-serif text-4xl sm:text-5xl font-medium tracking-tight text-white">
              {t.games.title}
            </h1>
          </div>
        </div>
      </section>

      {/* Main Console Bench + Expanded Studio CRT Monitor + Compact Platforms Panel */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left: Expanded Focused Game Display (8 columns) */}
          <div
            data-testid="game-room-monitor"
            className="lg:col-span-8 rounded-2xl bg-[#19191B] border border-stone-800 p-6 sm:p-8 lg:p-9 flex flex-col justify-between"
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-7 items-center">
              {/* Larger PVM Bezel Frame */}
              <div className="md:col-span-5">
                <div className="rounded-xl bg-[#0B0B0C] p-3.5 border-2 border-stone-700/80 shadow-2xl">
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
                          'repeating-linear-gradient(to bottom, transparent 0px, transparent 2px, rgba(0,0,0,0.45) 3px)',
                      }}
                    />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-[10px] font-mono text-stone-400 px-1">
                    <span>CH-01 · {selectedGame.platform.toUpperCase()}</span>
                    <span className="text-[#E04F4F]">RGB IN</span>
                  </div>
                </div>
              </div>

              {/* Expanded Game Metadata & Verdict */}
              <div className="md:col-span-7 flex flex-col justify-between h-full py-1">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-stone-400">
                    <span className="text-[#E04F4F] font-medium">{selectedGame.platform}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedGame.genre}</span>
                    <span aria-hidden="true">·</span>
                    <span>{statusLabel(selectedGame.status)}</span>
                    {selectedGame.rating && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-white tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-[#C60000] text-[#C60000]" />
                          {selectedGame.rating.toFixed(1)}
                        </span>
                      </>
                    )}
                  </div>

                  <h2 className="mt-3.5 font-serif text-3xl sm:text-4xl lg:text-[2.65rem] font-medium text-white leading-[1.08]">
                    {selectedGame.title}
                  </h2>

                  <p className="mt-4 text-sm sm:text-base lg:text-[17px] leading-relaxed text-stone-300">
                    {selectedGame.description}
                  </p>
                </div>

                <div className="mt-8 pt-5 border-t border-stone-800 flex flex-wrap items-center gap-2.5">
                  {linkedReview && (
                    <button
                      type="button"
                      onClick={() => setReviewOpen(true)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C60000] hover:bg-[#A30000] text-white text-xs font-medium transition-colors cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>{t.games.readReview}</span>
                    </button>
                  )}

                  {selectedGame.links?.map((link) => (
                    <a
                      key={link.platform + (link.label || '')}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-stone-700 text-xs font-medium text-stone-300 hover:border-stone-400 hover:text-white transition-colors"
                    >
                      <span>{link.label || formatPlatformLabel(link.platform)}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Compact Platform Logos Panel (4 columns, reduced width & height) */}
          <div
            data-testid="platform-logos-panel"
            data-full-room={isFullRoom ? 'true' : 'false'}
            className="lg:col-span-4 self-start rounded-2xl bg-[#141417] border border-stone-800 p-4 sm:p-5 flex flex-col shadow-xl"
          >
            <div className="flex items-start justify-between gap-2.5 pb-3.5 border-b border-stone-800">
              <div className="min-w-0">
                <p className="text-xs font-mono text-[#E04F4F]">{t.games.rackTitle}</p>
                <p className="text-[11px] text-stone-400 mt-0.5 leading-snug">
                  {t.games.rackHint}
                </p>
              </div>
              <button
                type="button"
                data-testid="platform-full-room"
                aria-pressed={isFullRoom}
                onClick={() => setActiveSelection('all')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  isFullRoom
                    ? 'bg-[#C60000] border-[#C60000] text-white shadow-[0_4px_14px_rgba(198,0,0,0.28)]'
                    : 'bg-stone-900/80 border-stone-700/80 text-stone-300 hover:text-white hover:border-stone-500'
                }`}
              >
                {t.games.allRoom}
              </button>
            </div>

            {/* Compact 2×2 Grid — Sony, Xbox, Nintendo & PC Brand Logos */}
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {PLATFORM_BRANDS.map((brand) => {
                const isColored = isFullRoom || activeSelection === brand.id;
                const isIndividuallySelected = activeSelection === brand.id;
                return (
                  <motion.button
                    key={brand.id}
                    type="button"
                    data-testid={`platform-logo-${brand.id}`}
                    data-colored={isColored ? 'true' : 'false'}
                    aria-pressed={isIndividuallySelected}
                    aria-label={brand.name}
                    onClick={() => activateBrand(brand)}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.985 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className={`group relative h-20 sm:h-[5.5rem] rounded-xl border flex items-center justify-center px-3.5 transition-all cursor-pointer ${
                      isColored
                        ? brand.activeCardClass
                        : 'bg-[#0E0E11] border-stone-800/90 hover:border-stone-600 hover:bg-[#131317]'
                    }`}
                  >
                    <PlatformBrandLogo
                      brand={brand.id}
                      className={`h-6 sm:h-[1.65rem] w-auto max-w-[82%] transition-colors duration-200 ${
                        isColored
                          ? brand.activeLogoClass
                          : 'text-stone-500 group-hover:text-stone-200'
                      }`}
                    />
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Shelf 1: Optical Disc Archive */}
      {opticalDiscs.length > 0 && (
        <section className="max-w-7xl mx-auto px-5 sm:px-8 mt-14">
          <div className="flex items-end justify-between pb-4 border-b border-stone-800">
            <div>
              <p className="text-xs font-mono text-[#E04F4F]">{t.games.shelf1Kicker}</p>
              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-white mt-1">
                {t.games.shelf1Title}
              </h2>
            </div>
            <span className="text-xs font-mono text-stone-500 tabular-nums">
              {opticalDiscs.length}{' '}
              {opticalDiscs.length === 1
                ? locale === 'pt'
                  ? 'disco'
                  : 'disc'
                : t.games.discsUnit}
            </span>
          </div>

          <div className="mt-6 p-6 rounded-2xl bg-[#161618] border-b-4 border-stone-700">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-5">
              {opticalDiscs.map((game) => {
                const active = game.id === selectedGame.id;
                const isPs2 = game.platform === 'PS2';
                return (
                  <button
                    key={game.id}
                    type="button"
                    data-testid={`game-dvd-${game.id}`}
                    onClick={() => selectGame(game.id)}
                    aria-pressed={active}
                    className={`group text-left flex flex-col cursor-pointer transition-transform duration-200 ${
                      active ? '-translate-y-2' : 'hover:-translate-y-1'
                    }`}
                  >
                    <div
                      className={`rounded-md overflow-hidden border bg-[#0E0E10] shadow-lg ${
                        active ? 'border-[#C60000] ring-2 ring-[#C60000]/40' : 'border-stone-700'
                      }`}
                    >
                      <div
                        className={`px-2 py-1 text-[9px] font-mono tracking-wider flex items-center justify-between ${
                          isPs2
                            ? 'bg-[#1D283A] text-stone-200'
                            : 'bg-[#1D3224] text-emerald-100'
                        }`}
                      >
                        <span>{game.platform}</span>
                        <span>DISC</span>
                      </div>
                      <div className="aspect-[3/4] overflow-hidden relative">
                        <SmartImage
                          src={game.cover}
                          alt={game.title}
                          fallbackTitle={game.title}
                          darkFallback
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </div>
                    </div>
                    <p
                      className={`mt-2.5 text-xs font-medium leading-snug line-clamp-2 ${
                        active ? 'text-white' : 'text-stone-300'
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
          <div className="flex items-end justify-between pb-4 border-b border-stone-800">
            <div>
              <p className="text-xs font-mono text-[#E04F4F]">{t.games.shelf2Kicker}</p>
              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-white mt-1">
                {t.games.shelf2Title}
              </h2>
            </div>
            <span className="text-xs font-mono text-stone-500 tabular-nums">
              {cartridges.length} {t.games.tapesUnit}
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
                  aria-pressed={active}
                  className={`group text-left rounded-t-2xl rounded-b-md bg-[#232327] border p-4 transition-all cursor-pointer ${
                    active
                      ? 'border-[#C60000] ring-2 ring-[#C60000]/30 -translate-y-1'
                      : 'border-stone-700 hover:border-stone-500'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3 px-1">
                    <div className="flex gap-1" aria-hidden="true">
                      <span className="w-6 h-1 rounded-full bg-stone-600" />
                      <span className="w-6 h-1 rounded-full bg-stone-600" />
                      <span className="w-6 h-1 rounded-full bg-stone-600" />
                    </div>
                    <span className="text-[10px] font-mono text-stone-400">
                      CART · {game.platform}
                    </span>
                  </div>

                  <div className="rounded-lg overflow-hidden border border-stone-800 bg-[#121214] grid grid-cols-12 items-center">
                    <div className="col-span-4 aspect-square bg-black">
                      <SmartImage
                        src={game.cover}
                        alt={game.title}
                        fallbackTitle={game.title}
                        darkFallback
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="col-span-8 p-3.5">
                      <p className="text-[10px] font-mono text-[#E04F4F]">{game.genre}</p>
                      <h3 className="font-serif text-base font-medium text-white line-clamp-1 mt-0.5">
                        {game.title}
                      </h3>
                      <p className="text-xs text-stone-400 line-clamp-2 mt-1">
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
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={linkedReview.title}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 sm:p-8"
            onClick={() => setReviewOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="max-w-2xl w-full max-h-[85vh] overflow-y-auto rounded-2xl bg-[#18181A] border border-stone-700 p-6 sm:p-10 shadow-2xl text-stone-200"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-stone-800">
                <div>
                  <p className="text-xs font-mono text-[#E04F4F]">{t.games.reviewHeader}</p>
                  <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-medium text-white">
                    {linkedReview.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setReviewOpen(false)}
                  aria-label={t.games.closeReview}
                  className="w-9 h-9 rounded-lg border border-stone-700 flex items-center justify-center text-stone-400 hover:text-white cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="mt-6 prose prose-invert max-w-none">
                <MdxRender
                  content={getReviewContent(linkedReview.slug, canonical)}
                  components={[mdxComponents]}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
