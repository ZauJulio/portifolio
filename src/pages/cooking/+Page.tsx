import { useData } from "vike-react/useData";

import { useLocale } from "@/i18n";
import { CookingPage } from "@/views/CookingPage";

import type { Data } from "./+data";

export default function CookingIndexPage() {
  const { locale } = useLocale();
  const { results: recipes, recipeBodies } = useData<Data>();

  return <CookingPage locale={locale} recipes={recipes} recipeBodies={recipeBodies} />;
}
