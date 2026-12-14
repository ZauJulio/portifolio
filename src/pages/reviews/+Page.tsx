import { useCallback } from "react";

import { useData } from "vike-react/useData";
import { navigate } from "vike/client/router";

import type { RouteId } from "@/components/design/Header";
import { useLocale, withLocale } from "@/i18n";
import { ReviewsPage } from "@/views/ReviewsPage";

import type { Data } from "./+data";

export default function ReviewsIndexPage() {
  const { locale } = useLocale();
  const { results: reviews, allReviews, searchQuery } = useData<Data>();

  const handleNavigate = useCallback(
    (route: RouteId) => {
      const logical = route === "home" ? "/" : `/${route}`;
      void navigate(withLocale(locale, logical));
    },
    [locale],
  );

  const handleSelectReview = useCallback(
    (slug?: string) => {
      const logical = slug ? `/reviews/${encodeURIComponent(slug)}` : "/reviews";
      void navigate(withLocale(locale, logical));
    },
    [locale],
  );

  return (
    <ReviewsPage
      locale={locale}
      reviews={allReviews ?? reviews}
      initialFilteredReviews={reviews}
      initialSearchQuery={searchQuery}
      onSelectReview={handleSelectReview}
      onNavigate={handleNavigate}
    />
  );
}
