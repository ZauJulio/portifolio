import { useMemo } from "react";

import { useData } from "vike-react/useData";

import { useLocale } from "@/i18n";
import { mapHyperdownRecipe } from "@/lib/cmsAdapter";
import { CookingPage } from "@/views/CookingPage";

import type { Data } from "./+data";

export default function CookingIndexPage() {
  const { locale } = useLocale();
  const { results, recipeBodies } = useData<Data>();

  const recipes = useMemo(
    () =>
      results.map((item) => ({
        ...mapHyperdownRecipe(item),
        body: recipeBodies?.[item.slug] ?? "",
      })),
    [results, recipeBodies],
  );

  return <CookingPage locale={locale} recipes={recipes} />;
}
