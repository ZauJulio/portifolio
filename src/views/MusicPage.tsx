import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  ArrowUpRight,
  ChevronDown,
  Disc3,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Search,
  SkipBack,
  SkipForward,
  Volume2,
  X,
} from "lucide-react";

import { Turntable3DStage } from "@/components/3d/TurntableStage";
import { SmartImage } from "@/components/design/SmartImage";
import type { Locale } from "@/i18n";
import {
  enChannels,
  enFavorites,
  enPlaylists,
  ptBRChannels,
  ptBRPlaylists,
} from "@/pages/music/data";
import { useYouTubePlaylist, type YouTubeTrack } from "@/pages/music/hooks/useYouTubePlaylist";
import {
  formatVisitCount,
  trackPathVisit,
  usePathCount,
  useVisitCounts,
} from "@/utils/editorialAnalytics";
import { getThumbnailSrc } from "@/utils/thumbnailUrl";

import type { Channel, Favorite, Playlist } from "@indago/hyper-json";

interface MusicPageProps {
  locale: Locale;
  initialPlaylistTracks?: Record<string, YouTubeTrack[]>;
}

function YouTubeMark({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <rect x="2" y="5" width="20" height="14" rx="4" stroke="currentColor" strokeWidth="1.8" />
      <path d="M10 9.25L15.25 12L10 14.75V9.25Z" fill="currentColor" />
    </svg>
  );
}

function YouTubeMusicIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="10" fill="#FF0000" />
      <circle cx="12" cy="12" r="6.2" stroke="#FFFFFF" strokeWidth="1.25" />
      <path d="M10.1 8.8L15.4 12L10.1 15.2V8.8Z" fill="#FFFFFF" />
    </svg>
  );
}

export function MusicPage({ locale, initialPlaylistTracks }: MusicPageProps) {
  const { t } = useTranslation();
  const favorites: Favorite[] = enFavorites;
  const playlists: Playlist[] = useMemo(
    () => (locale === "pt" ? ptBRPlaylists : enPlaylists),
    [locale],
  );
  const channels: Channel[] = useMemo(
    () => (locale === "pt" ? ptBRChannels : enChannels),
    [locale],
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [customTrack, setCustomTrack] = useState<Favorite | null>(null);
  const [expandedPlaylistId, setExpandedPlaylistId] = useState<string | null>(null);
  const [trackFilter, setTrackFilter] = useState("");
  const [isSpinning, setIsSpinning] = useState(true);
  const [showEmbed, setShowEmbed] = useState(false);
  const tracklistRef = useRef<HTMLDivElement>(null);

  // Close Liquid Glass preview modal on Escape and prevent background scroll while open
  useEffect(() => {
    if (!showEmbed) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowEmbed(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [showEmbed]);

  const activeTrack: Favorite = customTrack || favorites[activeIndex] || favorites[0];
  const getVisitCount = useVisitCounts();
  const activeTrackDiscoveries = usePathCount(`/music/track/${activeTrack.id}`, false);
  const expandedPlaylist = useMemo(
    () => playlists.find((pl) => pl.id === expandedPlaylistId) || null,
    [playlists, expandedPlaylistId],
  );
  const expandedPlaylistIndex = useMemo(
    () => playlists.findIndex((pl) => pl.id === expandedPlaylistId),
    [playlists, expandedPlaylistId],
  );

  const expandedInitialTracks = expandedPlaylist?.youtubeId
    ? initialPlaylistTracks?.[expandedPlaylist.youtubeId]
    : undefined;

  const {
    tracks: livePlaylistTracks,
    loading: loadingPlaylistTracks,
    error: playlistError,
    reload: reloadPlaylistTracks,
  } = useYouTubePlaylist(expandedPlaylist?.youtubeId, expandedInitialTracks);

  const filteredPlaylistTracks = useMemo(() => {
    const q = trackFilter.trim().toLowerCase();
    if (!q) return livePlaylistTracks;
    return livePlaylistTracks.filter(
      (tr) => tr.title.toLowerCase().includes(q) || tr.artist.toLowerCase().includes(q),
    );
  }, [livePlaylistTracks, trackFilter]);

  useEffect(() => {
    if (!expandedPlaylistId) return;
    const raf = window.requestAnimationFrame(() => {
      tracklistRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [expandedPlaylistId]);

  const selectTrack = (idx: number) => {
    const track = favorites[idx];
    setCustomTrack(null);
    setActiveIndex(idx);
    setIsSpinning(true);
    if (track) {
      trackPathVisit(`/music/track/${track.id}`, {
        category: "music_track",
        title: `${track.title} — ${track.artist}`,
        forceIncrement: true,
      });
    }
  };

  const selectPlaylistTrack = (pl: Playlist, tr: YouTubeTrack, openPlayer = false) => {
    setCustomTrack({
      id: tr.id,
      title: tr.title,
      artist: tr.artist,
      genre: pl.title,
      cover: tr.cover,
      youtubeId: tr.id,
    });
    setIsSpinning(true);
    setShowEmbed(openPlayer);
    trackPathVisit(`/music/track/${tr.id}`, {
      category: "music_track",
      title: `${tr.title} — ${tr.artist}`,
      forceIncrement: true,
    });
    if (!openPlayer) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const togglePlaylist = (pl: Playlist) => {
    setTrackFilter("");
    setExpandedPlaylistId((prev) => {
      const next = prev === pl.id ? null : pl.id;
      if (next) {
        trackPathVisit(`/music/playlist/${pl.id}`, {
          category: "music_playlist",
          title: pl.title,
          forceIncrement: true,
        });
      }
      return next;
    });
  };

  const stepTrack = (dir: 1 | -1) => {
    const nextIdx = (activeIndex + dir + favorites.length) % favorites.length;
    selectTrack(nextIdx);
  };

  const toggleSpin = () => {
    if (!isSpinning) {
      trackPathVisit(`/music/track/${activeTrack.id}`, {
        category: "music_track",
        title: `${activeTrack.title} — ${activeTrack.artist}`,
      });
    }
    setIsSpinning((s) => !s);
  };

  return (
    <div className="bg-[#F6F4EF] dark:bg-[#0D0D0F] text-[#141414] dark:text-stone-100 min-h-screen pb-20 overflow-x-clip transition-colors duration-200">
      {/* Record Store Hero: Listening Station & 3D Vintage Walnut Hi-Fi Turntable */}
      <section className="relative overflow-visible border-b border-stone-200 dark:border-stone-800/80 bg-[#FFFFFF] dark:bg-[#121215]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 sm:py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-6 items-center">
            {/* Left Column: Editorial Masthead + Player Controls */}
            <div className="lg:col-span-6 flex flex-col relative z-10">
              <p className="text-xs font-mono text-[#A30000] dark:text-[#E04F4F] mb-2">
                {t(($) => $.music.kicker)}
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl font-medium tracking-tight text-[#141414] dark:text-white">
                {t(($) => $.music.title)}
              </h1>
              <p className="mt-3 text-sm sm:text-base text-stone-600 dark:text-stone-400 max-w-xl leading-relaxed">
                {t(($) => $.music.subtitle)}
              </p>

              {/* Refactored Minimalist Hi-Fi Player & Transport Deck */}
              <div
                data-testid="music-player-console"
                className="mt-7 rounded-2xl border border-stone-200/90 dark:border-stone-800 bg-[#F9F8F6] dark:bg-[#171618] p-5 sm:p-6 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                  <div className="flex items-center gap-2 text-[#A30000] dark:text-[#E04F4F]">
                    <span
                      aria-hidden="true"
                      className={`w-2 h-2 rounded-full ${
                        isSpinning ? "bg-[#C60000]" : "bg-stone-400 dark:bg-stone-600"
                      }`}
                    />
                    <span>
                      CAT. ZJ-{String(activeIndex + 1).padStart(3, "0")}
                      {activeTrack.genre ? ` · ${activeTrack.genre}` : ""}
                    </span>
                    <span aria-hidden="true" className="text-stone-400 dark:text-stone-600">
                      ·
                    </span>
                    <span className="text-stone-500 dark:text-stone-400">
                      {formatVisitCount(activeTrackDiscoveries, locale)}{" "}
                      {activeTrackDiscoveries === 1
                        ? t(($) => $.analytics.discoverySingle)
                        : t(($) => $.analytics.discoveries)}
                    </span>
                  </div>
                  <span className="text-stone-400 dark:text-stone-500">
                    {String(activeIndex + 1).padStart(2, "0")} /{" "}
                    {String(favorites.length).padStart(2, "0")}
                  </span>
                </div>

                <div className="mt-3">
                  <h2 className="font-serif text-2xl sm:text-[2rem] font-medium text-[#141414] dark:text-white leading-tight">
                    {activeTrack.title}
                  </h2>
                  <p className="mt-1 text-sm sm:text-base text-stone-500 dark:text-stone-400">
                    {activeTrack.artist}
                  </p>
                </div>

                {/* Refactored Transport Controls Row */}
                <div className="mt-5 pt-4 border-t border-stone-200/80 dark:border-stone-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => stepTrack(-1)}
                      aria-label={t(($) => $.music.prevRecord)}
                      className="w-9 h-9 rounded-lg border border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:text-[#141414] dark:hover:text-white hover:border-stone-500 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <SkipBack className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={toggleSpin}
                      aria-label={
                        isSpinning ? t(($) => $.music.pausePlatter) : t(($) => $.music.spinRecord)
                      }
                      title={
                        isSpinning ? t(($) => $.music.pausePlatter) : t(($) => $.music.spinRecord)
                      }
                      className="w-9 h-9 rounded-lg bg-[#A30000] hover:bg-[#C60000] text-white inline-flex items-center justify-center transition-colors cursor-pointer"
                    >
                      {isSpinning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => stepTrack(1)}
                      aria-label={t(($) => $.music.nextRecord)}
                      className="w-9 h-9 rounded-lg border border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:text-[#141414] dark:hover:text-white hover:border-stone-500 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <SkipForward className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!showEmbed) {
                          trackPathVisit(`/music/track/${activeTrack.id}`, {
                            category: "music_track",
                            title: `${activeTrack.title} — ${activeTrack.artist}`,
                            forceIncrement: true,
                          });
                        }
                        setShowEmbed((prev) => !prev);
                      }}
                      className={`px-3.5 h-9 rounded-lg border text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                        showEmbed
                          ? "border-[#C60000] text-[#A30000] dark:text-[#F87171] bg-[#C60000]/8"
                          : "border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:border-stone-500"
                      }`}
                    >
                      <Volume2 className="w-3.5 h-3.5 text-[#C60000] dark:text-[#E04F4F]" />
                      <span>
                        {showEmbed
                          ? t(($) => $.music.hidePreview)
                          : t(($) => $.music.listenPreview)}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Elevated 3D Vintage Walnut Hi-Fi Turntable floating above hero bounds and player card */}
            <div className="lg:col-span-6 relative z-[99999] flex items-center justify-center lg:-mt-8 lg:-mb-24 lg:-translate-x-3 xl:translate-x-0 pointer-events-none">
              <Turntable3DStage
                track={activeTrack}
                isSpinning={isSpinning}
                onToggleSpin={toggleSpin}
                ariaLabel={
                  isSpinning ? t(($) => $.music.pausePlatter) : t(($) => $.music.spinRecord)
                }
              />
            </div>
          </div>
        </div>
      </section>

      {/* Record Crates: Favorite Singles */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 mt-12">
        <div className="flex items-end justify-between gap-4 pb-4 border-b border-stone-300 dark:border-stone-800">
          <div>
            <p className="text-xs font-mono text-[#A30000] dark:text-[#E04F4F]">
              {t(($) => $.music.crate1Kicker)}
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium mt-1 text-[#141414] dark:text-white">
              {t(($) => $.music.crate1Title)}
            </h2>
          </div>
          <span className="text-xs font-mono text-stone-500 dark:text-stone-400 tabular-nums">
            {favorites.length} LPs
          </span>
        </div>

        {/* Clean Record Crate Shelf */}
        <div className="relative overflow-hidden mt-6 p-5 sm:p-6 rounded-2xl bg-[#EAE5DC] dark:bg-[#181614] border-b-4 border-[#B8A994] dark:border-[#3A3026]">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-5">
            {favorites.map((track, idx) => {
              const selected = !customTrack && idx === activeIndex;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => selectTrack(idx)}
                  aria-label={`${track.title} — ${track.artist}`}
                  className={`group text-left flex flex-col cursor-pointer transition-transform duration-200 ${
                    selected ? "-translate-y-1.5" : "hover:-translate-y-1"
                  }`}
                >
                  {/* Record Sleeve + Peeking Vinyl Disc */}
                  <div className="relative aspect-square w-full">
                    <div
                      aria-hidden="true"
                      className={`absolute inset-y-2 right-0 w-[86%] rounded-full bg-[#141414] border border-stone-700 transition-transform duration-300 flex items-center justify-center ${
                        selected ? "translate-x-3.5" : "translate-x-1 group-hover:translate-x-3"
                      }`}
                    >
                      <div className="w-7 h-7 rounded-full bg-[#A30000]" />
                    </div>

                    <div
                      className={`relative z-10 w-[92%] h-full rounded-md overflow-hidden border shadow-md bg-[#1C1B1A] ${
                        selected
                          ? "border-[#C60000] ring-2 ring-[#C60000]/35"
                          : "border-stone-300 dark:border-stone-700"
                      }`}
                    >
                      <SmartImage
                        src={track.cover}
                        alt={track.title}
                        fallbackTitle={track.title}
                        fallbackSubtitle={track.artist}
                        darkFallback
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>

                  <div className="mt-3 pr-2">
                    <p
                      className={`text-sm font-semibold leading-snug line-clamp-1 ${
                        selected
                          ? "text-[#A30000] dark:text-[#F87171]"
                          : "text-[#141414] dark:text-stone-100"
                      }`}
                    >
                      {track.title}
                    </p>
                    <p className="text-xs text-stone-600 dark:text-stone-400 line-clamp-1 mt-0.5">
                      {track.artist}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Box-Set Playlists Shelf */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 mt-14">
        <div className="pb-4 border-b border-stone-300 dark:border-stone-800">
          <p className="text-xs font-mono text-[#A30000] dark:text-[#E04F4F]">
            {t(($) => $.music.crate2Kicker)}
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl font-medium mt-1 text-[#141414] dark:text-white">
            {t(($) => $.music.crate2Title)}
          </h2>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {playlists.map((pl, idx) => {
            const discoveries = getVisitCount(`/music/playlist/${pl.id}`);
            const isExpanded = expandedPlaylistId === pl.id;
            const resolvedTrackCount =
              (pl.youtubeId ? initialPlaylistTracks?.[pl.youtubeId]?.length : 0) || pl.trackCount;
            return (
              <button
                key={pl.id}
                type="button"
                data-testid={`playlist-card-${pl.id}`}
                aria-expanded={isExpanded}
                onClick={() => togglePlaylist(pl)}
                className={`group text-left rounded-xl border bg-[#FFFFFF] dark:bg-[#161618] overflow-hidden transition-all flex flex-col cursor-pointer ${
                  isExpanded
                    ? "border-[#C60000] ring-2 ring-[#C60000]/25 shadow-md"
                    : "border-stone-200 dark:border-stone-800 hover:border-[#141414] dark:hover:border-stone-600"
                }`}
              >
                <div className="aspect-[16/10] w-full bg-[#161514] overflow-hidden relative">
                  <SmartImage
                    src={pl.cover}
                    alt={pl.title}
                    fallbackTitle={pl.title}
                    fallbackSubtitle={pl.genre}
                    darkFallback
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between w-full">
                  <div>
                    <div className="flex items-center justify-between text-xs font-mono text-stone-500 dark:text-stone-400 mb-1.5">
                      <span>
                        LP-{String(idx + 1).padStart(2, "0")}
                        {pl.genre ? ` · ${pl.genre}` : ""}
                      </span>
                      <Disc3
                        className={`w-3.5 h-3.5 transition-colors ${
                          isExpanded
                            ? "text-[#C60000]"
                            : "text-stone-400 group-hover:text-[#C60000]"
                        }`}
                      />
                    </div>
                    <h3
                      className={`font-serif text-xl font-medium transition-colors ${
                        isExpanded
                          ? "text-[#A30000] dark:text-[#F87171]"
                          : "text-[#141414] dark:text-stone-100 group-hover:text-[#A30000] dark:group-hover:text-[#F87171]"
                      }`}
                    >
                      {pl.title}
                    </h3>
                    <p className="mt-2 text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                      {pl.description}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                    <span>
                      {resolvedTrackCount
                        ? `${resolvedTrackCount} ${t(($) => $.music.tracksUnit)} · `
                        : ""}
                      {formatVisitCount(discoveries, locale)}{" "}
                      {discoveries === 1
                        ? t(($) => $.analytics.discoverySingle)
                        : t(($) => $.analytics.discoveries)}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-[#141414] dark:text-stone-200">
                      <span>
                        {isExpanded ? t(($) => $.music.hideTracks) : t(($) => $.music.showTracks)}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
                          isExpanded ? "rotate-180 text-[#C60000]" : ""
                        }`}
                      />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Expanded Playlist Tracklist Panel */}
        {expandedPlaylist && (
          <div
            ref={tracklistRef}
            data-testid="expanded-playlist-tracks"
            className="mt-6 scroll-mt-24 rounded-2xl border border-stone-300/90 dark:border-stone-800 bg-[#FFFFFF] dark:bg-[#161618] shadow-sm overflow-hidden"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-stone-200 dark:border-stone-800 bg-[#FAF8F4] dark:bg-[#1A1A1E]">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-lg overflow-hidden border border-stone-200 dark:border-stone-700 bg-stone-900 shrink-0">
                  <SmartImage
                    src={expandedPlaylist.cover}
                    alt={expandedPlaylist.title}
                    fallbackTitle={expandedPlaylist.title}
                    darkFallback
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-mono text-[#A30000] dark:text-[#E04F4F] tabular-nums">
                    LP-{String(expandedPlaylistIndex + 1).padStart(2, "0")}
                    {expandedPlaylist.genre ? ` · ${expandedPlaylist.genre}` : ""}
                    {livePlaylistTracks.length > 0
                      ? ` · ${livePlaylistTracks.length} ${t(($) => $.music.tracksUnit)}`
                      : expandedPlaylist.trackCount
                        ? ` · ${expandedPlaylist.trackCount} ${t(($) => $.music.tracksUnit)}`
                        : ""}
                  </p>
                  <h3 className="font-serif text-lg sm:text-xl font-medium text-[#141414] dark:text-white truncate">
                    {expandedPlaylist.title}
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
                {livePlaylistTracks.length > 8 && (
                  <div className="relative flex-1 sm:w-52">
                    <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={trackFilter}
                      onChange={(e) => setTrackFilter(e.target.value)}
                      placeholder={t(($) => $.music.searchPlaceholder)}
                      aria-label={t(($) => $.music.searchPlaceholder)}
                      className="w-full h-9 pl-8 pr-7 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121215] text-xs text-[#141414] dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:border-[#A30000] dark:focus:border-[#F87171]"
                    />
                    {trackFilter && (
                      <button
                        type="button"
                        onClick={() => setTrackFilter("")}
                        aria-label={t(($) => $.common.close)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-400 hover:text-[#141414] dark:hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
                <a
                  href={`https://music.youtube.com/playlist?list=${expandedPlaylist.youtubeId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t(($) => $.music.openPlaylist)}
                  title={t(($) => $.music.openPlaylist)}
                  data-testid="open-youtube-music-icon"
                  className="w-9 h-9 rounded-lg border border-stone-300 dark:border-stone-700 hover:border-stone-500 inline-flex items-center justify-center transition-colors shrink-0"
                >
                  <YouTubeMusicIcon className="w-5 h-5" />
                </a>
                <button
                  type="button"
                  onClick={() => setExpandedPlaylistId(null)}
                  aria-label={t(($) => $.music.hideTracks)}
                  title={t(($) => $.music.hideTracks)}
                  className="w-9 h-9 rounded-lg border border-stone-300 dark:border-stone-700 text-stone-500 dark:text-stone-400 hover:text-[#141414] dark:hover:text-white hover:border-stone-500 inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {loadingPlaylistTracks ? (
              <div className="p-10 flex items-center justify-center gap-2.5 text-sm text-stone-500/75 dark:text-stone-400/70 opacity-75">
                <Loader2 className="w-4 h-4 animate-spin text-stone-400/70 dark:text-stone-500/70" />
                <span>{t(($) => $.common.loading)}</span>
              </div>
            ) : livePlaylistTracks.length > 0 ? (
              filteredPlaylistTracks.length > 0 ? (
                <div className="p-4 sm:p-5 max-h-[540px] overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-2">
                  {filteredPlaylistTracks.map((tr, trIdx) => {
                    const isCurrent = activeTrack.youtubeId === tr.id;
                    return (
                      <div
                        key={tr.id}
                        data-testid={`playlist-track-${tr.id}`}
                        className={`group flex items-center gap-2 p-2 rounded-xl border transition-colors ${
                          isCurrent
                            ? "border-[#C60000]/50 bg-[#C60000]/6 dark:bg-[#C60000]/12"
                            : "border-transparent hover:border-stone-200 dark:hover:border-stone-800 hover:bg-[#F7F5F0] dark:hover:bg-[#1E1E22]"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => selectPlaylistTrack(expandedPlaylist, tr, false)}
                          className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <span
                            className={`w-7 text-right text-xs font-mono tabular-nums shrink-0 ${
                              isCurrent
                                ? "text-[#A30000] dark:text-[#F87171] font-semibold"
                                : "text-stone-400 dark:text-stone-500"
                            }`}
                          >
                            {String(trIdx + 1).padStart(2, "0")}
                          </span>
                          <div className="w-10 h-10 rounded-md overflow-hidden border border-stone-200/80 dark:border-stone-700 bg-stone-900 shrink-0">
                            <SmartImage
                              src={tr.cover}
                              alt={tr.title}
                              fallbackTitle={tr.title}
                              darkFallback
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-sm font-medium leading-snug truncate ${
                                isCurrent
                                  ? "text-[#A30000] dark:text-[#F87171]"
                                  : "text-[#141414] dark:text-stone-100 group-hover:text-[#A30000] dark:group-hover:text-[#F87171]"
                              }`}
                            >
                              {tr.title}
                            </p>
                            <p className="text-xs text-stone-500 dark:text-stone-400 truncate mt-0.5 tabular-nums">
                              {tr.artist}
                              {tr.duration ? ` · ${tr.duration}` : ""}
                            </p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => selectPlaylistTrack(expandedPlaylist, tr, true)}
                          aria-label={`${t(($) => $.music.listenPreview)}: ${tr.title}`}
                          title={t(($) => $.music.listenPreview)}
                          data-testid={`playlist-track-play-${tr.id}`}
                          className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-stone-500 dark:text-stone-400 hover:text-white hover:bg-[#C60000] transition-colors shrink-0 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                        </button>

                        <a
                          href={tr.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${tr.title} — YouTube Music`}
                          title={tr.title}
                          className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-stone-400 hover:text-[#A30000] dark:hover:text-[#F87171] hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors shrink-0"
                        >
                          <ArrowUpRight className="w-4 h-4" />
                        </a>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-8 text-center text-sm text-stone-500 dark:text-stone-400">
                  {t(($) => $.music.noResults)}
                </div>
              )
            ) : (
              <div className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-stone-500 dark:text-stone-400">
                  <span>{playlistError?.message || t(($) => $.music.openPlaylist)}</span>
                  <button
                    type="button"
                    onClick={reloadPlaylistTracks}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 text-[#141414] dark:text-stone-200 hover:border-[#A30000] hover:text-[#A30000] dark:hover:text-[#F87171] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{locale === "pt" ? "Tentar novamente" : "Retry"}</span>
                  </button>
                </div>
                <div className="aspect-[16/9] max-h-[380px] w-full rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-black">
                  <iframe
                    src={`https://www.youtube.com/embed/videoseries?list=${expandedPlaylist.youtubeId}`}
                    title={expandedPlaylist.title}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Curated Channels Listening Corner (HyperJson content/channels) */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 mt-14">
        <div className="pb-4 border-b border-stone-300 dark:border-stone-800">
          <p className="text-xs font-mono text-[#A30000] dark:text-[#E04F4F]">
            {t(($) => $.music.channelsKicker)}
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl font-medium mt-1 text-[#141414] dark:text-white">
            {t(($) => $.music.channelsTitle)}
          </h2>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {channels.map((ch) => (
            <a
              key={ch.id}
              data-testid={`channel-card-${ch.id}`}
              href={ch.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[#FFFFFF] dark:bg-[#161618] border border-stone-200 dark:border-stone-800 hover:border-[#141414] dark:hover:border-stone-600 transition-colors"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-14 h-14 rounded-lg overflow-hidden border border-stone-200 dark:border-stone-700 bg-stone-900 shrink-0">
                  <SmartImage
                    src={getThumbnailSrc(ch.cover || "/avatar.png")}
                    alt={ch.name}
                    fallbackTitle={ch.name}
                    darkFallback
                    loading="eager"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-sm text-[#141414] dark:text-stone-100 group-hover:text-[#A30000] dark:group-hover:text-[#F87171] transition-colors truncate">
                    {ch.name}
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5 truncate">
                    {ch.handle} · {ch.topic}
                  </p>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-stone-400 group-hover:text-[#141414] dark:group-hover:text-white shrink-0" />
            </a>
          ))}
        </div>
      </section>

      {/* Liquid Glass 75% Viewport Preview Modal */}
      {showEmbed && (
        <dialog
          open
          aria-modal="true"
          aria-label={`${activeTrack.title} — ${activeTrack.artist}`}
          data-testid="music-preview-modal"
          className="fixed inset-0 z-[100000] m-0 max-w-none max-h-none w-full h-full border-0 bg-transparent flex items-center justify-center p-4 sm:p-6"
        >
          <button
            type="button"
            aria-label={t(($) => $.music.hidePreview)}
            onClick={() => setShowEmbed(false)}
            className="absolute inset-0 bg-black/55 backdrop-blur-md cursor-default"
          />
          <div className="relative z-10 w-[92vw] md:w-[75vw] h-[72vh] md:h-[75vh] rounded-3xl overflow-hidden flex flex-col bg-white/70 dark:bg-[#141418]/62 backdrop-blur-2xl backdrop-saturate-150 border border-white/45 dark:border-white/18 shadow-[inset_0_1px_0_rgba(255,255,255,0.6),inset_0_-1px_0_rgba(255,255,255,0.1),0_36px_96px_-16px_rgba(0,0,0,0.68)]">
            {/* Subtle Liquid Glass Top Specular Sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-white/35 dark:from-white/10 to-transparent"
            />

            {/* Frosted Glass Header Bar */}
            <div className="relative z-10 flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-black/8 dark:border-white/10">
              <div className="min-w-0">
                <p className="text-[11px] font-mono text-[#A30000] dark:text-[#F87171] tabular-nums">
                  CAT. ZJ-{String(activeIndex + 1).padStart(3, "0")}
                  {activeTrack.genre ? ` · ${activeTrack.genre}` : ""}
                </p>
                <div className="flex items-baseline gap-2.5 min-w-0 mt-0.5">
                  <h3 className="font-serif text-lg sm:text-xl font-medium text-[#141414] dark:text-white truncate">
                    {activeTrack.title}
                  </h3>
                  <span className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 truncate shrink-0">
                    {activeTrack.artist}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={`https://www.youtube.com/watch?v=${activeTrack.youtubeId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  title="YouTube"
                  className="h-9 px-2.5 rounded-full bg-white/55 dark:bg-white/10 hover:bg-white/80 dark:hover:bg-white/18 border border-white/50 dark:border-white/15 text-[#141414] dark:text-white inline-flex items-center gap-1 transition-colors"
                >
                  <YouTubeMark className="w-4 h-4" />
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => setShowEmbed(false)}
                  aria-label={t(($) => $.music.hidePreview)}
                  title={t(($) => $.music.hidePreview)}
                  className="w-9 h-9 rounded-full bg-white/55 dark:bg-white/10 hover:bg-white/80 dark:hover:bg-white/18 border border-white/50 dark:border-white/15 text-[#141414] dark:text-white inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Full-Bleed Embedded Preview Player */}
            <div className="relative z-10 flex-1 min-h-0 p-3.5 sm:p-5">
              <div className="w-full h-full rounded-2xl overflow-hidden border border-white/35 dark:border-white/12 bg-black shadow-2xl">
                <iframe
                  src={`https://www.youtube.com/embed/${activeTrack.youtubeId}?autoplay=0`}
                  title={`${activeTrack.title} — ${activeTrack.artist}`}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          </div>
        </dialog>
      )}
    </div>
  );
}
