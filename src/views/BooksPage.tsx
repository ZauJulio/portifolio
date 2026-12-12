import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import enBooksJson from "@content/books/en/books.json";
import ptBRBooksJson from "@content/books/pt-BR/books.json";
import { ArrowUpRight, BookOpen, Star } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { Book3DExhibitionStage } from "@/components/3d/BookExhibitionStage";
import { getBookLeatherStyle } from "@/components/3d/BookExhibitionStage/leather";
import { DEFAULT_STUDIO_LIGHT } from "@/components/3d/BookExhibitionStage/materials";
import { BookShelfDisplay } from "@/components/design/BookShelfDisplay";
import { Link } from "@/components/navigation/Link";
import type { Locale } from "@/i18n";
import { formatPlatformLabel } from "@/utils/dateFormat";
import { trackPathVisit } from "@/utils/editorialAnalytics";

import type { ReviewMeta } from "@indago/hyper-down";
import type { Book } from "@indago/hyper-json";

interface BooksPageProps {
  locale: Locale;
  reviews?: ReviewMeta[];
  initialBookId?: string;
}

export function BooksPage({ locale, reviews = [], initialBookId }: BooksPageProps) {
  const { t } = useTranslation();
  const books: Book[] = useMemo(
    () => (locale === "pt" ? ptBRBooksJson.items : enBooksJson.items),
    [locale],
  );
  const [statusFilter, setStatusFilter] = useState<"all" | "finished" | "want-to-read">("all");
  const [selectedId, setSelectedId] = useState<string>(initialBookId || "1984");

  const filteredBooks = useMemo(() => {
    if (statusFilter === "all") return books;
    return books.filter((b) => b.status === statusFilter);
  }, [books, statusFilter]);

  const selectedBook: Book = books.find((b) => b.id === selectedId) || filteredBooks[0] || books[0];

  const selectedLeather = useMemo(() => getBookLeatherStyle(selectedBook.id), [selectedBook.id]);

  const linkedReview = useMemo(
    () => reviews.find((r) => r.type === "book" && r.subjectId === selectedBook.id),
    [reviews, selectedBook.id],
  );

  const statusLabel = (status: Book["status"]) => {
    if (status === "finished") return t(($) => $.books.statusFinished);
    if (status === "reading") return t(($) => $.books.statusReading);
    return t(($) => $.books.statusShelf);
  };

  const handleSelectBook = (id: string) => {
    setSelectedId(id);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="bg-[#F9F8F6] dark:bg-[#0D0D0E] text-[#141414] dark:text-stone-100 min-h-screen pb-20 transition-colors duration-200">
      {/* Library Reading Room Header */}
      <section className="border-b border-stone-200 dark:border-stone-800/80 bg-[#FFFFFF] dark:bg-[#121214]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-7 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-xs font-mono text-[#A30000] dark:text-[#E04F4F] mb-1.5">
              {t(($) => $.books.kicker)}
            </p>
            <h1 className="font-serif text-3xl sm:text-5xl font-medium tracking-tight text-[#141414] dark:text-white">
              {t(($) => $.books.title)}
            </h1>
          </div>

          <div className="flex items-center gap-1 p-1 bg-stone-200/75 dark:bg-stone-900 border border-transparent dark:border-stone-800 rounded-lg w-fit">
            {(
              [
                { id: "all", label: `${t(($) => $.books.filterAll)} (${books.length})` },
                { id: "finished", label: t(($) => $.books.filterFinished) },
                { id: "want-to-read", label: t(($) => $.books.filterShelf) },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id);
                  const nextPool =
                    tab.id === "all" ? books : books.filter((b) => b.status === tab.id);
                  if (nextPool.length > 0 && !nextPool.some((b) => b.id === selectedId)) {
                    setSelectedId(nextPool[0].id);
                  }
                }}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === tab.id
                    ? "bg-[#FFFFFF] dark:bg-stone-100 text-[#141414] shadow-xs"
                    : "text-stone-600 dark:text-stone-400 hover:text-[#141414] dark:hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Centerpiece Curatorial Exhibition Pedestal */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-7">
        <div
          data-testid="book-exhibition-pedestal"
          className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-[#FFFFFF] dark:bg-[#141417] overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-sm"
        >
          {/* Left: Physically-Based 3D Gallery Pedestal Stage (Three.js PBR) */}
          <div className="lg:col-span-5 relative bg-[#111114] p-5 sm:p-7 flex flex-col items-center justify-center min-h-[410px] overflow-hidden">
            {/* Subtle Architectural Dot Grid & Warm Studio Overhead Halo */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 hero-architectural-grid opacity-25"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full bg-[#FFE6C4]/10 blur-3xl"
            />

            <Book3DExhibitionStage
              book={selectedBook}
              leather={selectedLeather}
              studioLight={DEFAULT_STUDIO_LIGHT}
            />
          </div>

          {/* Right: Curatorial Placard & Reading Notes */}
          <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-between">
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedBook.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-stone-500 dark:text-stone-400">
                  <span className="text-[#A30000] dark:text-[#E04F4F] font-medium">
                    {selectedBook.genre}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{statusLabel(selectedBook.status)}</span>
                  {selectedBook.rating && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-[#141414] dark:text-stone-100 font-semibold tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-[#C60000] text-[#C60000]" />
                        {selectedBook.rating.toFixed(1)} / 5.0
                      </span>
                    </>
                  )}
                </div>

                <h2 className="mt-3 font-serif text-3xl sm:text-4xl font-medium text-[#141414] dark:text-white leading-tight">
                  {selectedBook.title}
                </h2>
                <p className="mt-1.5 text-base font-serif italic text-stone-600 dark:text-stone-400">
                  {selectedBook.author}
                </p>

                <div className="mt-7 py-6 border-y border-stone-200 dark:border-stone-800">
                  <p className="text-xs font-mono text-stone-400 dark:text-stone-500 mb-2">
                    {t(($) => $.books.readerNote)}
                  </p>
                  <p className="font-serif text-lg leading-relaxed text-stone-700 dark:text-stone-300">
                    “{selectedBook.description || ""}”
                  </p>
                </div>

                {/* Accession Definition List */}
                <dl className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                  <div>
                    <dt className="text-stone-400 dark:text-stone-500 font-mono">
                      {t(($) => $.books.author)}
                    </dt>
                    <dd className="mt-1 text-stone-800 dark:text-stone-200 font-medium">
                      {selectedBook.author}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-stone-400 dark:text-stone-500 font-mono">
                      {t(($) => $.books.genre)}
                    </dt>
                    <dd className="mt-1 text-stone-800 dark:text-stone-200 font-medium">
                      {selectedBook.genre}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-stone-400 dark:text-stone-500 font-mono">
                      {t(($) => $.books.statusLabel)}
                    </dt>
                    <dd className="mt-1 text-stone-800 dark:text-stone-200 font-medium">
                      {statusLabel(selectedBook.status)}
                    </dd>
                  </div>
                </dl>
              </motion.div>
            </AnimatePresence>

            <div className="mt-8 pt-6 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                {linkedReview && (
                  <Link
                    to={`/reviews/${linkedReview.slug}`}
                    data-testid="book-review-link"
                    onClick={() => {
                      trackPathVisit(`/reviews/${linkedReview.slug}`, {
                        category: "review",
                        title: linkedReview.title,
                      });
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C60000] hover:bg-[#A30000] text-white text-xs font-medium transition-colors no-underline shadow-xs"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>{t(($) => $.books.readReview)}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 opacity-85" />
                  </Link>
                )}

                {selectedBook.links?.map((link) => (
                  <a
                    key={link.platform}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-stone-300 dark:border-stone-700 text-xs font-medium text-stone-700 dark:text-stone-300 hover:border-[#141414] dark:hover:border-stone-400 hover:text-[#141414] dark:hover:text-white transition-colors"
                  >
                    <span>{formatPlatformLabel(link.platform, locale)}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Standing Bookshelf Section */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 mt-14">
        <div className="mb-6">
          <p className="text-xs font-mono text-[#A30000] dark:text-[#E04F4F]">
            {t(($) => $.books.shelfKicker)}
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl font-medium mt-1 text-[#141414] dark:text-white">
            {t(($) => $.books.shelfTitle)}
          </h2>
        </div>

        <BookShelfDisplay
          books={filteredBooks}
          selectedBookId={selectedBook.id}
          onSelectBook={handleSelectBook}
          studioLight={DEFAULT_STUDIO_LIGHT}
        />
      </section>
    </div>
  );
}
