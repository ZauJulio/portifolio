import { useTranslation } from "react-i18next";

import { ArrowLeftIcon, ExternalLinkIcon, Loader2Icon, Music2Icon, PlayIcon } from "lucide-react";
import { useData } from "vike-react/useData";

import { ShareButton } from "@/components/content/ShareButton";
import { SmartImage } from "@/components/design/SmartImage";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { Link } from "@/components/navigation/Link";

import { useYouTubePlaylist } from "../hooks/useYouTubePlaylist";

import type { Data } from "./+data";

export default function PlaylistPage() {
  const { t } = useTranslation();
  const playlist = useData<Data>();
  const { tracks, loading, error } = useYouTubePlaylist(playlist.youtubeId, playlist.initialTracks);

  const ytLink = playlist.youtubeId
    ? `https://music.youtube.com/playlist?list=${playlist.youtubeId}`
    : "";

  return (
    <div className="min-h-screen bg-[#F6F4EF] dark:bg-[#0D0D0E] text-[#141414] dark:text-stone-100 font-sans transition-colors">
      <div className="max-w-4xl mx-auto px-5 sm:px-8 pt-8 pb-2 flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/music"
          className="inline-flex items-center gap-2 text-sm text-stone-600 dark:text-stone-400 hover:text-[#A30000] dark:hover:text-[#F87171] transition-colors no-underline"
        >
          <ArrowLeftIcon className="size-4" />
          <span>{t(($) => $.music.title)}</span>
        </Link>

        <Breadcrumbs
          items={[
            { label: t(($) => $.common.home), href: "/" },
            { label: t(($) => $.music.title), href: "/music" },
            { label: playlist.title },
          ]}
        />
      </div>

      <section className="py-8 px-5 sm:px-8">
        <div className="max-w-4xl mx-auto rounded-2xl bg-white dark:bg-[#141416] border border-stone-200 dark:border-stone-800 p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col sm:flex-row items-start gap-6">
            <div className="relative size-28 md:size-36 rounded-xl overflow-hidden shrink-0 border border-stone-200 dark:border-stone-800 shadow-md">
              <SmartImage
                src={playlist.cover}
                alt={playlist.title}
                className="w-full h-full object-cover"
                loading="eager"
              />
            </div>
            <div className="min-w-0 flex-1 w-full">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h1 className="font-serif text-3xl md:text-4xl font-medium text-[#141414] dark:text-white">
                    {playlist.title}
                  </h1>
                  {playlist.description && (
                    <p className="text-stone-600 dark:text-stone-400 mt-2 max-w-2xl leading-relaxed">
                      {playlist.description}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 mt-3 text-sm text-stone-500 dark:text-stone-400">
                    {tracks.length > 0 ? (
                      <span>{tracks.length} tracks</span>
                    ) : (
                      playlist.trackCount && <span>{playlist.trackCount} tracks</span>
                    )}
                    {playlist.genre && <span>&bull; {playlist.genre}</span>}
                    {ytLink && (
                      <a
                        href={ytLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[#A30000] dark:text-[#F87171] hover:underline no-underline"
                      >
                        <span>YouTube Music</span>
                        <ExternalLinkIcon className="size-3.5" />
                      </a>
                    )}
                  </div>
                </div>
                <ShareButton
                  title={`Zau Julio | ${playlist.title}`}
                  description={playlist.description}
                />
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-stone-200 dark:border-stone-800">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-16 text-stone-400/75 dark:text-stone-500/75 opacity-75">
                <Loader2Icon className="size-7 animate-spin mb-3 text-stone-400/70 dark:text-stone-500/70" />
                <p className="text-sm">{t(($) => $.common.loading)}</p>
              </div>
            ) : error ? (
              <div className="text-center py-16 px-4">
                <div className="inline-flex p-4 rounded-full bg-red-500/10 text-[#A30000] dark:text-red-400 mb-4">
                  <Music2Icon className="size-8" />
                </div>
                <h3 className="text-xl font-semibold text-[#141414] dark:text-white mb-2">
                  Could not load tracks
                </h3>
                <p className="text-stone-600 dark:text-stone-400 max-w-md mx-auto text-sm">
                  The playlist might be private or temporarily unreachable.
                </p>
                {ytLink && (
                  <a
                    href={ytLink}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-6 inline-flex items-center gap-2 bg-[#C60000] hover:bg-[#A30000] text-white px-4 py-2 rounded-full text-sm font-medium transition-colors no-underline"
                  >
                    Open in YouTube Music
                  </a>
                )}
              </div>
            ) : (
              <div className="space-y-1">
                {tracks.map((track, index) => (
                  <a
                    key={track.id}
                    href={track.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center gap-4 p-3 hover:bg-stone-100 dark:hover:bg-stone-800/60 rounded-xl transition-all no-underline cursor-pointer"
                  >
                    <span className="w-6 text-center text-sm font-mono text-stone-400 dark:text-stone-500 group-hover:text-[#A30000] dark:group-hover:text-[#F87171] font-medium tabular-nums">
                      {index + 1}
                    </span>

                    <div className="relative shrink-0">
                      {track.cover ? (
                        <div className="size-12 rounded-full overflow-hidden border border-stone-300 dark:border-stone-700 shadow-xs group-hover:border-[#C60000]/50 transition-all">
                          <img
                            src={track.cover}
                            alt={track.title}
                            className="w-full h-full object-cover group-hover:animate-[spin_8s_linear_infinite]"
                          />
                          <div className="absolute inset-0 m-auto size-3 bg-stone-900 rounded-full border border-stone-600" />
                        </div>
                      ) : (
                        <div className="size-12 rounded-full bg-stone-100 dark:bg-stone-800 flex items-center justify-center border border-stone-200 dark:border-stone-700">
                          <Music2Icon className="size-5 text-stone-400 dark:text-stone-500" />
                        </div>
                      )}

                      <div className="absolute inset-0 m-auto size-12 rounded-full bg-black/45 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-[1px]">
                        <PlayIcon className="size-5 text-white fill-white" />
                      </div>
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-[#141414] dark:text-white group-hover:text-[#A30000] dark:group-hover:text-[#F87171] transition-colors truncate">
                        {track.title}
                      </p>
                      <p className="text-sm text-stone-500 dark:text-stone-400 truncate">
                        {track.artist}
                      </p>
                    </div>

                    {track.duration && (
                      <span className="text-xs font-mono text-stone-400 dark:text-stone-500 tabular-nums shrink-0">
                        {track.duration}
                      </span>
                    )}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
