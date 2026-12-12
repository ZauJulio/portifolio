import { useData } from "vike-react/useData";

import { useLocale } from "@/i18n";
import { CinemaPage } from "@/views/CinemaPage";

import type { Data } from "./+data";

export default function CinemaIndexPage() {
  const { locale } = useLocale();
  const { reviews = [] } = useData<Data>();

  return <CinemaPage locale={locale} reviews={reviews} />;
}
