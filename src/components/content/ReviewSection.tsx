import { useTranslation } from "react-i18next";

import { MdxRender } from "@indago/hyper-down";
import { MessageSquareIcon } from "lucide-react";

import { mdxComponents } from "@/components/mdx/mdx-components";
import { useLocale } from "@/i18n";
import { getReviewContent } from "@/pages/reviews/data";

import type { ReviewMeta } from "@indago/hyper-down";

/** Renders a review's MDX body inline on its subject's own page (game/book/cinema). */
export function ReviewSection({ review }: { review?: ReviewMeta }) {
  const { displayLocale } = useLocale();
  const { t } = useTranslation();

  if (!review) return null;

  const Content = getReviewContent(review.slug, review.locale);

  return (
    <div className="mt-10 pt-8 border-t border-stone-200 dark:border-stone-800">
      <div className="flex items-center gap-2 mb-4 text-sm text-stone-500 dark:text-stone-400">
        <MessageSquareIcon className="size-4 text-[#A30000] dark:text-[#F87171]" />
        <span>{t(($) => $.reviews.kind[review.kind as NonNullable<typeof review.kind>])}</span>
        {review.date && (
          <span suppressHydrationWarning>
            &bull;{" "}
            {new Date(review.date).toLocaleDateString(displayLocale, {
              timeZone: "UTC",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </span>
        )}
      </div>

      <div className="prose dark:prose-invert max-w-none">
        <MdxRender
          content={Content}
          components={[mdxComponents]}
          fallback={<ContentSkeleton />}
          empty={
            <div className="text-stone-500 dark:text-stone-400">
              {t(($) => $.reviews.contentNotFound)}
            </div>
          }
        />
      </div>
    </div>
  );
}

const ContentSkeleton = () => (
  <div className="animate-pulse space-y-4 my-4">
    <div className="h-4 bg-stone-200 dark:bg-stone-800 rounded w-3/4" />
    <div className="h-4 bg-stone-200 dark:bg-stone-800 rounded w-full" />
    <div className="h-4 bg-stone-200 dark:bg-stone-800 rounded w-5/6" />
  </div>
);
