import { useMemo } from "react";

import { useData } from "vike-react/useData";

import { useLocale } from "@/i18n";
import { mapHyperdownReview } from "@/lib/cmsAdapter";
import { GamesPage } from "@/views/GamesPage";

import type { Data } from "./+data";

export default function GamesIndexPage() {
  const { locale } = useLocale();
  const { reviews: rawReviews } = useData<Data>();

  const reviews = useMemo(
    () => (rawReviews ?? []).map((item) => mapHyperdownReview(item)),
    [rawReviews],
  );

  return <GamesPage locale={locale} reviews={reviews} />;
}
