import { useCallback, useMemo } from "react";

import { useData } from "vike-react/useData";
import { navigate } from "vike/client/router";

import type { RouteId } from "@/components/design/Header";
import { useTheme } from "@/context/ThemeContext";
import { useLocale, withLocale } from "@/i18n";
import { mapHyperdownArticle } from "@/lib/cmsAdapter";
import { HomePage } from "@/views/HomePage";

import type { Data } from "./+data";

export default function IndexPage() {
  const { locale } = useLocale();
  const { theme } = useTheme();
  const { articles: rawArticles } = useData<Data>();

  const articles = useMemo(
    () => rawArticles.map((item) => mapHyperdownArticle(item)),
    [rawArticles],
  );

  const handleNavigate = useCallback(
    (route: RouteId, slug?: string) => {
      const logical =
        route === "home" ? "/" : slug ? `/${route}/${encodeURIComponent(slug)}` : `/${route}`;
      void navigate(withLocale(locale, logical));
    },
    [locale],
  );

  return <HomePage locale={locale} theme={theme} articles={articles} onNavigate={handleNavigate} />;
}
