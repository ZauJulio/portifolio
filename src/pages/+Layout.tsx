import { useCallback, type ReactNode } from "react";
import { I18nextProvider } from "react-i18next";

import { SpeedInsights } from "@vercel/speed-insights/react";
import { usePageContext } from "vike-react/usePageContext";
import { navigate } from "vike/client/router";

import { Analytics, ToastProvider } from "@/components";
import { Footer } from "@/components/design/Footer";
import { Header, type RouteId } from "@/components/design/Header";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";
import { i18nByLocale, I18N, stripLocale, withLocale, type Locale } from "@/i18n";

import "@fontsource/geist-sans/400.css";
import "@fontsource/geist-sans/500.css";
import "@fontsource/geist-sans/600.css";
import "@fontsource/geist-sans/700.css";
import "@fontsource/geist-mono/400.css";
import "@fontsource/geist-mono/500.css";

import "@/root.css";

const PAGE_ACCENTS: Record<string, React.CSSProperties> = {
  games: { "--page-500": "#14b8a6", "--page-400": "#2dd4bf", "--page-300": "#5eead4" },
  books: { "--page-500": "#f59e0b", "--page-400": "#fbbf24", "--page-300": "#fcd34d" },
  cinema: { "--page-500": "#8b5cf6", "--page-400": "#a78bfa", "--page-300": "#c4b5fd" },
} as Record<string, React.CSSProperties>;

const ROUTE_IDS = new Set<RouteId>([
  "home",
  "articles",
  "cooking",
  "photography",
  "music",
  "books",
  "games",
  "cinema",
  "reviews",
  "links",
  "about",
]);

function routeIdFromPath(pathname: string): RouteId {
  const clean = stripLocale(pathname);
  const seg = clean.split("/").filter(Boolean)[0] ?? "home";
  return ROUTE_IDS.has(seg as RouteId) ? (seg as RouteId) : "home";
}

function accentForPath(pathname: string): React.CSSProperties | undefined {
  const segment = pathname
    .replace(/^\/(en|pt)(?=\/|$)/, "")
    .split("/")
    .filter(Boolean)[0];
  return segment ? PAGE_ACCENTS[segment] : undefined;
}

function EditorialShell({ children }: { children: ReactNode }) {
  const pageContext = usePageContext();
  const locale = (pageContext.locale ?? I18N.defaultLocale) as Locale;
  const { theme, toggleTheme } = useTheme();

  const currentRoute = routeIdFromPath(pageContext.urlPathname);
  const accent = accentForPath(pageContext.urlPathname);
  const isPhotographyRoot = stripLocale(pageContext.urlPathname) === "/photography";

  const handleNavigate = useCallback(
    (route: RouteId, slug?: string) => {
      const logical =
        route === "home" ? "/" : slug ? `/${route}/${encodeURIComponent(slug)}` : `/${route}`;
      void navigate(withLocale(locale, logical));
    },
    [locale],
  );

  const handleLocaleChange = useCallback(
    (nextLocale: Locale) => {
      if (nextLocale === locale) return;
      const logical = stripLocale(pageContext.urlPathname);
      const search = pageContext.urlParsed?.searchOriginal ?? "";
      void navigate(`${withLocale(nextLocale, logical)}${search}`);
    },
    [locale, pageContext.urlPathname, pageContext.urlParsed?.searchOriginal],
  );

  return (
    <div
      style={accent}
      className="min-h-screen flex flex-col bg-[#F9F8F6] text-[#141414] dark:bg-[#0D0D0E] dark:text-[#F5F5F4] selection:bg-[#A30000]/15 selection:text-[#A30000] dark:selection:bg-[#C60000]/30 dark:selection:text-white transition-colors duration-300"
    >
      <Header
        currentRoute={currentRoute}
        onNavigate={handleNavigate}
        locale={locale}
        onChangeLocale={handleLocaleChange}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <div className="flex-1 flex flex-col">{children}</div>

      {!isPhotographyRoot && (
        <Footer
          currentRoute={currentRoute}
          onNavigate={handleNavigate}
          locale={locale}
          onChangeLocale={handleLocaleChange}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      )}
    </div>
  );
}

export default function LayoutDefault({ children }: { children: ReactNode }) {
  const pageContext = usePageContext();
  const { locale = I18N.defaultLocale } = pageContext;

  return (
    <I18nextProvider i18n={i18nByLocale[locale as Locale]}>
      <ThemeProvider>
        <ToastProvider>
          <EditorialShell>{children}</EditorialShell>
          <Analytics />
          <SpeedInsights />
        </ToastProvider>
      </ThemeProvider>
    </I18nextProvider>
  );
}
