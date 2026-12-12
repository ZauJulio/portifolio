import { useData } from "vike-react/useData";

import { useLocale } from "@/i18n";
import { BooksPage } from "@/views/BooksPage";

import type { Data } from "./+data";

export default function BooksIndexPage() {
  const { locale } = useLocale();
  const { reviews = [] } = useData<Data>();

  return <BooksPage locale={locale} reviews={reviews} />;
}
