import { CalendarIcon, ClockIcon } from "lucide-react";

import { SmartImage } from "@/components/design/SmartImage";
import { Link } from "@/components/navigation/Link";
import { useLocale } from "@/i18n";

/** Minimal shape shared by article and recipe metadata for a suggestion card. */
export interface RelatedItem {
  slug: string;
  title: string;
  description?: string;
  cover?: string;
  date?: string;
  readingTime?: string;
  tags?: string[];
}

interface RelatedContentProps {
  /** Section heading (e.g. "You might also like"). */
  title: string;
  /** URL segment under `BASE_URL`, e.g. `"articles"` or `"cooking"`. */
  basePath: string;
  /** Tag-ranked suggestions (already limited server-side). */
  items: RelatedItem[];
}

export function RelatedContent({ title, basePath, items }: RelatedContentProps) {
  const { displayLocale } = useLocale();

  if (items.length === 0) return null;

  return (
    <section>
      <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#141414] dark:text-white mb-6">
        {title}
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {items.map((item) => (
          <Link
            key={item.slug}
            to={`${import.meta.env.BASE_URL}${basePath}/${item.slug}`}
            className="group flex flex-col rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#141416] overflow-hidden hover:border-[#A30000]/50 dark:hover:border-red-500/50 transition-all duration-300 no-underline shadow-xs"
          >
            {item.cover && (
              <div className="aspect-video overflow-hidden bg-stone-200 dark:bg-stone-900">
                <SmartImage
                  src={item.cover}
                  alt={item.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
            )}

            <div className="p-5 flex flex-col gap-2">
              <div className="flex items-center gap-3 text-xs font-mono text-stone-500 dark:text-stone-400">
                {item.date && (
                  <span className="inline-flex items-center gap-1" suppressHydrationWarning>
                    <CalendarIcon className="size-3" />
                    {new Date(item.date).toLocaleDateString(displayLocale, {
                      timeZone: "UTC",
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                )}
                {item.readingTime && (
                  <span className="inline-flex items-center gap-1">
                    <ClockIcon className="size-3" />
                    {item.readingTime}
                  </span>
                )}
              </div>

              <h3 className="font-serif text-base font-medium text-[#141414] dark:text-white group-hover:text-[#A30000] dark:group-hover:text-[#F87171] transition-colors line-clamp-2">
                {item.title}
              </h3>

              {item.description && (
                <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed line-clamp-3">
                  {item.description}
                </p>
              )}

              {item.tags && item.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {item.tags.slice(0, 3).map((tag) => (
                    <span
                      key={tag}
                      className="text-xs px-2 py-0.5 rounded-full bg-red-500/10 text-[#A30000] dark:text-red-400 border border-red-500/20"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
