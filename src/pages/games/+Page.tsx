import { useData } from "vike-react/useData";

import { useLocale } from "@/i18n";
import { GamesPage } from "@/views/GamesPage";

import type { Data } from "./+data";

export default function GamesIndexPage() {
  const { locale } = useLocale();
  const { reviews = [] } = useData<Data>();

  return <GamesPage locale={locale} reviews={reviews} />;
}
