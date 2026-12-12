import { useTranslation } from "react-i18next";

import { ArrowLeftIcon, ClockIcon, GamepadIcon, StarIcon } from "lucide-react";
import { useData } from "vike-react/useData";

import { ReviewSection } from "@/components/content/ReviewSection";
import { SubjectHeader } from "@/components/content/SubjectHeader";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { Link } from "@/components/navigation/Link";

// Code styling is only needed where MDX bodies render — importing it here
// (ReviewSection renders conditionally) keeps the stylesheet off every other page.
import "highlight.js/styles/github-dark.css";

import type { Data } from "./+data";

export default function GamePage() {
  const { t } = useTranslation();
  const game = useData<Data>();

  return (
    <div className="min-h-screen bg-[#F6F4EF] dark:bg-[#0D0D0E] text-[#141414] dark:text-stone-100 font-sans transition-colors">
      <div className="max-w-4xl mx-auto px-5 sm:px-8 pt-8 pb-2 flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/games"
          className="inline-flex items-center gap-2 text-sm text-stone-600 dark:text-stone-400 hover:text-[#A30000] dark:hover:text-[#F87171] transition-colors no-underline"
        >
          <ArrowLeftIcon className="size-4" />
          <span>{t(($) => $.games.title)}</span>
        </Link>

        <Breadcrumbs
          items={[
            { label: t(($) => $.common.home), href: "/" },
            { label: t(($) => $.games.title), href: "/games" },
            { label: game.title },
          ]}
        />
      </div>

      <section className="py-8 px-5 sm:px-8 pb-20">
        <div className="max-w-4xl mx-auto rounded-2xl bg-white dark:bg-[#141416] border border-stone-200 dark:border-stone-800 p-6 sm:p-10 shadow-xs">
          <SubjectHeader
            variant="game"
            cover={game.cover}
            title={game.title}
            description={game.description}
            slugHref={`/games/${game.id}`}
            links={game.links}
            accentColor={game.accentColor}
            meta={
              <>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-500/10 text-teal-800 dark:text-teal-400 border border-teal-500/20">
                  {t(($) => $.games.status[game.status])}
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <GamepadIcon className="size-4" />
                  {game.platform}
                </span>

                {game.genre && <span>&bull; {game.genre}</span>}

                {typeof game.rating === "number" && (
                  <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                    <StarIcon className="size-4 fill-amber-500 dark:fill-amber-400" />
                    {game.rating.toFixed(1)}
                  </span>
                )}

                {typeof game.hoursPlayed === "number" && (
                  <span className="inline-flex items-center gap-1">
                    <ClockIcon className="size-4" />
                    {game.hoursPlayed}h
                  </span>
                )}
              </>
            }
          />

          <ReviewSection review={game.review} />
        </div>
      </section>
    </div>
  );
}
