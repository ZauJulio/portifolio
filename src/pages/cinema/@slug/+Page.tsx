import { useTranslation } from "react-i18next";

import { ArrowLeftIcon, CalendarIcon, StarIcon } from "lucide-react";
import { useData } from "vike-react/useData";

import { ReviewSection } from "@/components/content/ReviewSection";
import { SubjectHeader } from "@/components/content/SubjectHeader";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { Link } from "@/components/navigation/Link";
import { MovieKindIcon } from "@/lib/movie-kind";

// Code styling is only needed where MDX bodies render — importing it here
// (ReviewSection renders conditionally) keeps the stylesheet off every other page.
import "highlight.js/styles/github-dark.css";

import type { Data } from "./+data";

export default function CinemaDetailPage() {
  const { t } = useTranslation();
  const movie = useData<Data>();

  return (
    <div className="min-h-screen bg-[#F6F4EF] dark:bg-[#0D0D0E] text-[#141414] dark:text-stone-100 font-sans transition-colors">
      <div className="max-w-4xl mx-auto px-5 sm:px-8 pt-8 pb-2 flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/cinema"
          className="inline-flex items-center gap-2 text-sm text-stone-600 dark:text-stone-400 hover:text-[#A30000] dark:hover:text-[#F87171] transition-colors no-underline"
        >
          <ArrowLeftIcon className="size-4" />
          <span>{t(($) => $.movies.title)}</span>
        </Link>

        <Breadcrumbs
          items={[
            { label: t(($) => $.common.home), href: "/" },
            { label: t(($) => $.movies.title), href: "/cinema" },
            { label: movie.title },
          ]}
        />
      </div>

      <section className="py-8 px-5 sm:px-8 pb-20">
        <div className="max-w-4xl mx-auto rounded-2xl bg-white dark:bg-[#141416] border border-stone-200 dark:border-stone-800 p-6 sm:p-10 shadow-xs">
          <SubjectHeader
            variant="movie"
            cover={movie.cover}
            title={movie.title}
            description={movie.description}
            slugHref={`/cinema/${movie.id}`}
            links={movie.links}
            meta={
              <>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-500/10 text-violet-700 dark:text-violet-400 border border-violet-500/20">
                  {t(($) => $.movies.status[movie.status])}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MovieKindIcon kind={movie.kind} className="size-4" />
                  {t(($) => $.movies.kind[movie.kind])}
                </span>
                {movie.year && (
                  <span className="inline-flex items-center gap-1">
                    <CalendarIcon className="size-4" />
                    {movie.year}
                  </span>
                )}
                {movie.genre && <span>&bull; {movie.genre}</span>}
                {typeof movie.rating === "number" && (
                  <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                    <StarIcon className="size-4 fill-amber-500 dark:fill-amber-400" />
                    {movie.rating.toFixed(1)}
                  </span>
                )}
              </>
            }
          />

          <ReviewSection review={movie.review} />
        </div>
      </section>
    </div>
  );
}
