import { useCallback, useMemo } from "react";

import { useData } from "vike-react/useData";
import { navigate } from "vike/client/router";

import { useTheme } from "@/context/ThemeContext";
import { useLocale, withLocale } from "@/i18n";
import { mapHyperdownArticle, mapHyperdownReview } from "@/lib/cmsAdapter";
import { ArticlesPage } from "@/views/ArticlesPage";

import type { RouteId } from "@/components/design/Header";
import type { Data } from "./+data";

export default function ArticlesIndexPage() {
  const { locale } = useLocale();
  const { theme } = useTheme();
  const { results, reviews: rawReviews } = useData<Data>();

  const articles = useMemo(
    () => results.map((item) => mapHyperdownArticle(item)),
    [results],
  );

  const reviews = useMemo(
    () => (rawReviews ?? []).map((item) => mapHyperdownReview(item)),
    [rawReviews],
  );

  const handleNavigate = useCallback(
    (route: RouteId, slug?: string) => {
      const logical =
        route === "home" ? "/" : slug ? `/${route}/${encodeURIComponent(slug)}` : `/${route}`;
      void navigate(withLocale(locale, logical));
    },
    [locale],
  );

  const handleSelectArticle = useCallback(
    (slug?: string) => {
      const logical = slug ? `/articles/${encodeURIComponent(slug)}` : "/articles";
      void navigate(withLocale(locale, logical));
    },
    [locale],
  );

  return (
    <ArticlesPage
      locale={locale}
      theme={theme}
      articles={articles}
      reviews={reviews}
      onSelectArticle={handleSelectArticle}
      onNavigate={handleNavigate}
    />
  );
}
