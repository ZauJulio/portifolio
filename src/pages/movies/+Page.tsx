import { useMemo } from "react";

import { useData } from "vike-react/useData";

import { useLocale } from "@/i18n";
import { mapHyperdownReview } from "@/lib/cmsAdapter";
import { MoviesPage } from "@/views/MoviesPage";

import type { Data } from "./+data";

export default function MoviesIndexPage() {
  const { locale } = useLocale();
  const { reviews: rawReviews } = useData<Data>();

  const reviews = useMemo(
    () => (rawReviews ?? []).map((item) => mapHyperdownReview(item)),
    [rawReviews],
  );

  return <MoviesPage locale={locale} reviews={reviews} />;
}
