import { useCallback, useMemo } from "react";

import { useData } from "vike-react/useData";
import { navigate } from "vike/client/router";

import { useLocale, withLocale } from "@/i18n";
import { mapHyperdownReview } from "@/lib/cmsAdapter";
import { ReviewsPage } from "@/views/ReviewsPage";

import type { RouteId } from "@/components/design/Header";
import type { Data } from "./+data";

export default function ReviewsIndexPage() {
  const { locale } = useLocale();
  const { results } = useData<Data>();

  const reviews = useMemo(
    () => results.map((item) => mapHyperdownReview(item)),
    [results],
  );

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
      reviews={reviews}
      onSelectReview={handleSelectReview}
      onNavigate={handleNavigate}
    />
  );
}
