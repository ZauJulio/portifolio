import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { useComposed } from "@indago/hyper-json/hooks";
import { ArrowLeftIcon, CameraIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useData } from "vike-react/useData";

import { ShareButton } from "@/components/content/ShareButton";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { Link } from "@/components/navigation/Link";
import { useLocale } from "@/i18n";

import { PhotoGrid } from "../components/PhotoGrid";

import type { Data } from "./+data";

export default function AlbumPage() {
  const { displayLocale } = useLocale();
  const { t } = useTranslation();
  const album = useData<Data>();

  const [activeTag, setActiveTag] = useState("All");
  const [photoPage, setPhotoPage] = useState(1);

  const tags = useMemo(() => {
    const set = new Set<string>(["All"]);
    for (const photo of album.photos) {
      for (const tag of photo.tags ?? []) set.add(tag);
    }
    return Array.from(set);
  }, [album.photos]);

  const tagFilter = activeTag !== "All" ? [{ key: "tags" as const, value: activeTag }] : [];

  const {
    paginated: { items: pagedPhotos, totalPages: photoTotalPages, page: photoCurrentPage },
  } = useComposed(album.photos, {
    filters: tagFilter,
    searchFields: ["title", "description", "alt", "location"],
    page: photoPage,
    perPage: 12,
  });

  return (
    <div className="min-h-screen bg-[#F6F4EF] dark:bg-[#0D0D0E] text-[#141414] dark:text-stone-100 font-sans transition-colors">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-8 pb-2 flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/photography"
          className="inline-flex items-center gap-2 text-sm text-stone-600 dark:text-stone-400 hover:text-[#A30000] dark:hover:text-[#F87171] transition-colors no-underline"
        >
          <ArrowLeftIcon className="size-4" />
          <span>{t(($) => $.photography.title)}</span>
        </Link>

        <Breadcrumbs
          items={[
            { label: t(($) => $.common.home), href: "/" },
            { label: t(($) => $.photography.title), href: "/photography" },
            { label: album.name },
          ]}
        />
      </div>

      {/* Album Header */}
      <section className="py-8 px-5 sm:px-8">
        <div className="max-w-6xl mx-auto flex items-start gap-4">
          <div className="size-14 rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800 shadow-xs flex items-center justify-center bg-white dark:bg-stone-900 shrink-0">
            <CameraIcon className="size-6 text-[#A30000] dark:text-[#F87171]" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="font-serif text-3xl md:text-4xl font-medium text-[#141414] dark:text-white">
                  {album.name}
                </h1>
                {album.description && (
                  <p className="text-stone-600 dark:text-stone-400 mt-1.5 max-w-2xl leading-relaxed">
                    {album.description}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-stone-500 dark:text-stone-400">
                  {album.date && (
                    <span suppressHydrationWarning>
                      {new Date(album.date).toLocaleDateString(displayLocale, {
                        timeZone: "UTC",
                        year: "numeric",
                        month: "long",
                      })}
                    </span>
                  )}
                  {album.location && <span>• {album.location}</span>}
                  <span>
                    • {album.photos.length} {t(($) => $.photography.photos)}
                  </span>
                </div>
              </div>
              <ShareButton title={`Zau Julio | ${album.name}`} description={album.description} />
            </div>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="pb-6 px-5 sm:px-8">
        <div className="max-w-6xl mx-auto space-y-3">
          {tags.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-stone-500 dark:text-stone-400 uppercase tracking-wider font-medium shrink-0">
                {t(($) => $.common.tags)}
              </span>
              {tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    setActiveTag(tag);
                    setPhotoPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs transition-all duration-200 border cursor-pointer ${
                    tag === activeTag
                      ? "bg-[#141414] dark:bg-stone-100 text-white dark:text-[#141414] border-[#141414] dark:border-stone-100 font-medium"
                      : "bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-400 border-stone-200 dark:border-stone-800 hover:border-[#141414] dark:hover:border-stone-500 hover:text-[#141414] dark:hover:text-white"
                  }`}
                >
                  {tag === "All" ? t(($) => $.common.all) : tag}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Photo Grid */}
      <section className="pb-12 px-5 sm:px-8">
        <div className="max-w-6xl mx-auto">
          <PhotoGrid
            photos={pagedPhotos}
            albumSlug={album.id}
            baseUrl={`${import.meta.env.BASE_URL}photography/`}
          />
        </div>
      </section>

      {/* Pagination */}
      {photoTotalPages > 1 && (
        <section className="pb-20 px-5 sm:px-8">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center justify-center gap-4 px-6 py-4 border-t border-stone-200 dark:border-stone-800">
              <button
                type="button"
                disabled={photoCurrentPage <= 1}
                onClick={() => setPhotoPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-sm text-stone-700 dark:text-stone-300 hover:border-stone-400 dark:hover:border-stone-600 transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeftIcon className="size-4" />
                {t(($) => $.cooking.prevPage)}
              </button>
              <div className="flex items-center gap-2">
                {Array.from({ length: photoTotalPages }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setPhotoPage(n)}
                    className={`size-8 rounded-lg text-sm transition-colors cursor-pointer ${
                      n === photoCurrentPage
                        ? "bg-[#141414] dark:bg-stone-100 text-white dark:text-[#141414] font-medium"
                        : "text-stone-500 dark:text-stone-400 hover:text-[#141414] dark:hover:text-white hover:bg-stone-200/70 dark:hover:bg-stone-800"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={photoCurrentPage >= photoTotalPages}
                onClick={() => setPhotoPage((p) => Math.min(photoTotalPages, p + 1))}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-sm text-stone-700 dark:text-stone-300 hover:border-stone-400 dark:hover:border-stone-600 transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              >
                {t(($) => $.cooking.nextPage)}
                <ChevronRightIcon className="size-4" />
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
