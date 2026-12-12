import { useTranslation } from "react-i18next";

import { ArrowLeftIcon, StarIcon, UserIcon } from "lucide-react";
import { useData } from "vike-react/useData";

import { ReviewSection } from "@/components/content/ReviewSection";
import { SubjectHeader } from "@/components/content/SubjectHeader";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { Link } from "@/components/navigation/Link";

// Code styling is only needed where MDX bodies render — importing it here
// (ReviewSection renders conditionally) keeps the stylesheet off every other page.
import "highlight.js/styles/github-dark.css";

import type { Data } from "./+data";

export default function BookPage() {
  const { t } = useTranslation();
  const book = useData<Data>();

  return (
    <div className="min-h-screen bg-[#F6F4EF] dark:bg-[#0D0D0E] text-[#141414] dark:text-stone-100 font-sans transition-colors">
      <div className="max-w-4xl mx-auto px-5 sm:px-8 pt-8 pb-2 flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/books"
          className="inline-flex items-center gap-2 text-sm text-stone-600 dark:text-stone-400 hover:text-[#A30000] dark:hover:text-[#F87171] transition-colors no-underline"
        >
          <ArrowLeftIcon className="size-4" />
          <span>{t(($) => $.books.title)}</span>
        </Link>

        <Breadcrumbs
          items={[
            { label: t(($) => $.common.home), href: "/" },
            { label: t(($) => $.books.title), href: "/books" },
            { label: book.title },
          ]}
        />
      </div>

      <section className="py-8 px-5 sm:px-8 pb-20">
        <div className="max-w-4xl mx-auto rounded-2xl bg-white dark:bg-[#141416] border border-stone-200 dark:border-stone-800 p-6 sm:p-10 shadow-xs">
          <SubjectHeader
            variant="book"
            cover={book.cover}
            title={book.title}
            description={book.description}
            slugHref={`/books/${book.id}`}
            links={book.links}
            meta={
              <>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-800 dark:text-amber-400 border border-amber-500/20">
                  {t(($) => $.books.status[book.status])}
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <UserIcon className="size-4" />
                  {book.author}
                </span>

                {book.genre && <span>&bull; {book.genre}</span>}
                {typeof book.rating === "number" && (
                  <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                    <StarIcon className="size-4 fill-amber-500 dark:fill-amber-400" />
                    {book.rating.toFixed(1)}
                  </span>
                )}
              </>
            }
          />

          <ReviewSection review={book.review} />
        </div>
      </section>
    </div>
  );
}
