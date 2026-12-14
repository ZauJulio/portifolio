import { useCallback } from "react";

import { useData } from "vike-react/useData";
import { navigate } from "vike/client/router";

import type { RouteId } from "@/components/design/Header";
import { useTheme } from "@/context/ThemeContext";
import { useLocale, withLocale } from "@/i18n";
import { ArticlesPage } from "@/views/ArticlesPage";

import type { Data } from "./+data";

export default function ArticlesIndexPage() {
  const { locale } = useLocale();
  const { theme } = useTheme();
  const {
    results,
    allArticles,
    matchedSections = [],
    reviews = [],
    searchQuery = "",
    viewMode = "frontpage",
  } = useData<Data>();

  const handleNavigate = useCallback(
    (route: RouteId, slug?: string) => {
      const logical =
        route === "home" ? "/" : slug ? `/${route}/${encodeURIComponent(slug)}` : `/${route}`;
      void navigate(withLocale(locale, logical));
    },
    [locale],
  );

  const handleSelectArticle = useCallback(
    (slug?: string, headingId?: string) => {
      const base = slug ? `/articles/${encodeURIComponent(slug)}` : "/articles";
      const logical = slug && headingId ? `${base}#${encodeURIComponent(headingId)}` : base;
      void navigate(withLocale(locale, logical));
    },
    [locale],
  );

  return (
    <ArticlesPage
      locale={locale}
      theme={theme}
      articles={allArticles ?? results}
      initialFilteredArticles={results}
      initialMatchedSections={matchedSections}
      reviews={reviews}
      initialSearchQuery={searchQuery}
      initialViewMode={viewMode}
      onSelectArticle={handleSelectArticle}
      onNavigate={handleNavigate}
    />
  );
}
