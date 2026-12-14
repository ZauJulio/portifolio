import { useData } from "vike-react/useData";

import { useLocale } from "@/i18n";
import { CookingPage } from "@/views/CookingPage";

import type { Data } from "./+data";

export default function CookingIndexPage() {
  const { locale } = useLocale();
  const { results: recipes, allRecipes, recipeBodies, searchQuery } = useData<Data>();

  return (
    <CookingPage
      locale={locale}
      recipes={allRecipes ?? recipes}
      initialFilteredRecipes={recipes}
      recipeBodies={recipeBodies}
      initialSearchQuery={searchQuery}
    />
  );
}
