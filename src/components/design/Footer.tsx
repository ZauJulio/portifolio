import { useTranslation } from "react-i18next";

import { ZauLogo } from "@/components/icons/Logo";
import type { Locale } from "@/i18n";

import { PreferencesControls } from "./PreferencesControls";

import type { RouteId, ThemeMode } from "./Header";

const CURRENT_YEAR = new Date().getFullYear();

interface FooterProps {
  currentRoute: RouteId;
  onNavigate: (route: RouteId) => void;
  locale: Locale;
  onChangeLocale: (next: Locale) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export function Footer({
  currentRoute,
  onNavigate,
  locale,
  onChangeLocale,
  theme,
  onToggleTheme,
}: FooterProps) {
  const { t } = useTranslation();
  const isCinemaOrGames = currentRoute === "cinema" || currentRoute === "games";
  const useLightLogo = theme === "dark" || isCinemaOrGames;

  const links: { route: RouteId; label: string }[] = [
    { route: "articles", label: t(($) => $.nav.articles) },
    { route: "photography", label: t(($) => $.nav.photography) },
    { route: "cooking", label: t(($) => $.nav.cooking) },
    { route: "music", label: t(($) => $.nav.music) },
    { route: "books", label: t(($) => $.nav.books) },
    { route: "games", label: t(($) => $.nav.games) },
    { route: "cinema", label: t(($) => $.nav.movies) },
    { route: "reviews", label: t(($) => $.nav.reviews) },
    { route: "links", label: t(($) => $.nav.links) },
    { route: "about", label: t(($) => $.nav.about) },
  ];

  return (
    <footer
      className={`border-t transition-colors duration-200 ${
        isCinemaOrGames
          ? "bg-[#09090B] border-stone-800/90 text-stone-400"
          : "bg-[#F4F2ED] dark:bg-[#0A0A0B] border-stone-200 dark:border-stone-800/90 text-stone-600 dark:text-stone-400"
      }`}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 pb-8 border-b border-current/10">
          <button
            type="button"
            onClick={() => onNavigate("home")}
            className="flex items-center gap-3 cursor-pointer w-fit"
          >
            <ZauLogo variant={useLightLogo ? "light" : "dark"} className="w-7 h-7" />
            <span
              className={`font-serif text-base font-semibold ${
                isCinemaOrGames ? "text-stone-100" : "text-[#141414] dark:text-stone-100"
              }`}
            >
              Zaú Júlio
            </span>
          </button>

          <nav
            aria-label={t(($) => $.nav.siteMap)}
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm"
          >
            {links.map((item) => (
              <button
                key={item.route}
                type="button"
                onClick={() => onNavigate(item.route)}
                className={`transition-colors cursor-pointer ${
                  currentRoute === item.route
                    ? isCinemaOrGames
                      ? "text-white font-medium"
                      : "text-[#A30000] dark:text-[#F87171] font-medium"
                    : isCinemaOrGames
                      ? "hover:text-white"
                      : "hover:text-[#141414] dark:hover:text-white"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>© {CURRENT_YEAR} Zaú Júlio</span>
            <span aria-hidden="true">·</span>
            <span>zaujulio.com</span>
            <span aria-hidden="true">·</span>
            <a href="mailto:zaujulio.dev@gmail.com" className="hover:underline underline-offset-4">
              zaujulio.dev@gmail.com
            </a>
          </div>

          <PreferencesControls
            locale={locale}
            onChangeLocale={onChangeLocale}
            theme={theme}
            onToggleTheme={onToggleTheme}
            forceDarkSurface={isCinemaOrGames}
            dropdownDirection="up"
          />
        </div>
      </div>
    </footer>
  );
}
