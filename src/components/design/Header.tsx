import { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";

import { ArrowUpRight, ChevronDown, Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { ZauLogo } from "@/components/icons/Logo";
import type { Locale } from "@/i18n";

import { PreferencesControls } from "./PreferencesControls";

export type RouteId =
  | "home"
  | "articles"
  | "photography"
  | "cooking"
  | "music"
  | "books"
  | "games"
  | "cinema"
  | "reviews"
  | "links"
  | "about";

export type ThemeMode = "dark" | "light";

interface HeaderProps {
  currentRoute: RouteId;
  onNavigate: (route: RouteId, slug?: string) => void;
  locale: Locale;
  onChangeLocale: (next: Locale) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export function Header({
  currentRoute,
  onNavigate,
  locale,
  onChangeLocale,
  theme,
  onToggleTheme,
}: HeaderProps) {
  const { t } = useTranslation();
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isCinemaOrGames = currentRoute === "cinema" || currentRoute === "games";
  const useLightLogo = theme === "dark" || isCinemaOrGames;
  const isArchiveActive = ["music", "books", "games", "cinema", "reviews", "about"].includes(
    currentRoute,
  );

  const archiveSpaces: { route: RouteId; label: string; desc: string }[] = [
    { route: "music", label: t(($) => $.nav.music), desc: t(($) => $.nav.musicDesc) },
    { route: "books", label: t(($) => $.nav.books), desc: t(($) => $.nav.booksDesc) },
    { route: "games", label: t(($) => $.nav.games), desc: t(($) => $.nav.gamesDesc) },
    { route: "cinema", label: t(($) => $.nav.movies), desc: t(($) => $.nav.moviesDesc) },
    { route: "reviews", label: t(($) => $.nav.reviews), desc: t(($) => $.nav.reviewsDesc) },
    { route: "about", label: t(($) => $.nav.about), desc: t(($) => $.nav.aboutDesc) },
  ];

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setArchiveOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setArchiveOpen(false);
        setMobileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const go = (route: RouteId) => {
    setArchiveOpen(false);
    setMobileOpen(false);
    onNavigate(route);
  };

  const navLinkClass = (active: boolean) =>
    `relative py-1 text-[13px] tracking-[0.01em] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
      isCinemaOrGames
        ? active
          ? 'text-white font-medium after:content-[""] after:absolute after:left-0 after:right-0 after:-bottom-1 after:h-[1px] after:bg-[#C60000]'
          : "text-stone-400 hover:text-stone-100"
        : active
          ? 'text-[#141414] dark:text-white font-medium after:content-[""] after:absolute after:left-0 after:right-0 after:-bottom-1 after:h-[1px] after:bg-[#C60000]'
          : "text-stone-500 dark:text-stone-400 hover:text-[#141414] dark:hover:text-stone-100"
    }`;

  return (
    <>
      <header
        className={`sticky top-0 z-50 border-b transition-colors duration-200 ${
          isCinemaOrGames
            ? "bg-[#0B0B0D]/82 border-white/[0.06] text-white backdrop-blur-xl"
            : "bg-[#F9F8F6]/82 dark:bg-[#0D0D0E]/82 border-stone-200/70 dark:border-white/[0.06] text-[#141414] dark:text-stone-100 backdrop-blur-xl"
        }`}
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-14 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => go("home")}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer group"
            aria-label={t(($) => $.nav.goHome)}
          >
            <ZauLogo
              variant={useLightLogo ? "light" : "dark"}
              className="w-[26px] h-[26px] transition-transform duration-200 group-hover:scale-105"
            />
            <span className="font-serif text-[16px] font-medium tracking-tight">Zaú Júlio</span>
          </button>

          <nav
            aria-label={t(($) => $.nav.primaryNav)}
            className="hidden md:flex items-center gap-7"
          >
            <button
              type="button"
              onClick={() => go("home")}
              className={navLinkClass(currentRoute === "home")}
            >
              {t(($) => $.nav.home)}
            </button>
            <button
              type="button"
              onClick={() => go("articles")}
              className={navLinkClass(currentRoute === "articles")}
            >
              {t(($) => $.nav.articles)}
            </button>
            <button
              type="button"
              onClick={() => go("photography")}
              className={navLinkClass(currentRoute === "photography")}
            >
              {t(($) => $.nav.photography)}
            </button>
            <button
              type="button"
              onClick={() => go("cooking")}
              className={navLinkClass(currentRoute === "cooking")}
            >
              {t(($) => $.nav.cooking)}
            </button>

            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setArchiveOpen((prev) => !prev)}
                aria-expanded={archiveOpen}
                aria-haspopup="menu"
                className={`inline-flex items-center gap-1 ${navLinkClass(isArchiveActive)}`}
              >
                <span>{t(($) => $.nav.archive)}</span>
                <ChevronDown
                  className={`w-3 h-3 opacity-65 transition-transform duration-150 ${
                    archiveOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {archiveOpen && (
                <div
                  role="menu"
                  className={`absolute right-0 mt-3 w-64 rounded-lg border p-1.5 shadow-xl backdrop-blur-xl ${
                    isCinemaOrGames
                      ? "bg-[#141416]/95 border-stone-800 text-stone-100"
                      : "bg-[#FFFFFF]/95 dark:bg-[#141416]/95 border-stone-200/90 dark:border-stone-800 text-[#141414] dark:text-stone-100"
                  }`}
                >
                  {archiveSpaces.map((space) => {
                    const active = currentRoute === space.route;
                    return (
                      <button
                        key={space.route}
                        type="button"
                        role="menuitem"
                        onClick={() => go(space.route)}
                        className={`w-full text-left px-3 py-2 rounded-md transition-colors flex flex-col cursor-pointer ${
                          active
                            ? isCinemaOrGames
                              ? "bg-white/[0.08] text-white"
                              : "bg-stone-100 dark:bg-white/[0.07] text-[#A30000] dark:text-[#F87171]"
                            : isCinemaOrGames
                              ? "hover:bg-white/[0.05]"
                              : "hover:bg-stone-100/70 dark:hover:bg-white/[0.05]"
                        }`}
                      >
                        <span className="text-[13px] font-medium">{space.label}</span>
                        <span
                          className={`text-[11px] ${
                            isCinemaOrGames
                              ? "text-stone-400"
                              : "text-stone-500 dark:text-stone-400"
                          }`}
                        >
                          {space.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden md:flex items-center gap-1">
              <PreferencesControls
                locale={locale}
                onChangeLocale={onChangeLocale}
                theme={theme}
                onToggleTheme={onToggleTheme}
                forceDarkSurface={isCinemaOrGames}
                dropdownDirection="down"
                minimal
              />
            </div>

            <span
              aria-hidden="true"
              className={`hidden md:block w-px h-3.5 mx-1 ${
                isCinemaOrGames ? "bg-stone-800" : "bg-stone-300/80 dark:bg-stone-800"
              }`}
            />

            <button
              type="button"
              onClick={() => go("links")}
              className={`hidden md:inline-flex items-center gap-1 py-1 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentRoute === "links"
                  ? "text-[#A30000] dark:text-[#F87171]"
                  : isCinemaOrGames
                    ? "text-stone-200 hover:text-white"
                    : "text-[#141414] dark:text-stone-200 hover:text-[#A30000] dark:hover:text-[#F87171]"
              }`}
            >
              <span>{t(($) => $.nav.contact)}</span>
              <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label={t(($) => $.nav.openMenu)}
              aria-expanded={mobileOpen}
              className={`md:hidden inline-flex items-center justify-center w-10 h-10 -mr-2 rounded-lg transition-colors cursor-pointer ${
                isCinemaOrGames
                  ? "text-stone-200 hover:text-white hover:bg-white/[0.06]"
                  : "text-[#141414] dark:text-stone-200 hover:bg-stone-200/50 dark:hover:bg-white/[0.06]"
              }`}
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
              aria-hidden="true"
            />

            <motion.dialog
              open
              aria-modal="true"
              aria-label={t(($) => $.nav.primaryNav)}
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="fixed top-0 right-0 bottom-0 left-auto m-0 p-0 max-w-xs max-h-none h-full w-[82vw] bg-[#F9F8F6] dark:bg-[#0E0E10] text-[#141414] dark:text-stone-100 border-0 border-l border-stone-200/80 dark:border-stone-800/90 shadow-2xl flex flex-col justify-between overflow-hidden"
            >
              <div className="px-6 h-14 border-b border-stone-200/70 dark:border-stone-800/80 flex items-center justify-between shrink-0">
                <button
                  type="button"
                  onClick={() => go("home")}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <ZauLogo variant={theme === "dark" ? "light" : "dark"} className="w-6 h-6" />
                  <span className="font-serif text-[15px] font-medium">Zaú Júlio</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label={t(($) => $.nav.closeMenu)}
                  className="w-10 h-10 -mr-2 rounded-lg flex items-center justify-center text-stone-500 dark:text-stone-400 hover:text-[#141414] dark:hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
                <div>
                  <p className="text-[10px] font-mono tracking-wider text-stone-400 dark:text-stone-500 mb-2">
                    {t(($) => $.nav.mainGroup)}
                  </p>
                  <div className="divide-y divide-stone-200/60 dark:divide-stone-800/70">
                    {[
                      { route: "home" as RouteId, label: t(($) => $.nav.home) },
                      { route: "articles" as RouteId, label: t(($) => $.nav.articles) },
                      { route: "reviews" as RouteId, label: t(($) => $.nav.reviews) },
                    ].map((item) => {
                      const active = currentRoute === item.route;
                      return (
                        <button
                          key={item.route}
                          type="button"
                          onClick={() => go(item.route)}
                          className={`w-full min-h-[44px] py-2 flex items-center justify-between text-left transition-colors cursor-pointer ${
                            active
                              ? "text-[#A30000] dark:text-[#F87171]"
                              : "text-[#141414] dark:text-stone-200 hover:text-[#A30000] dark:hover:text-white"
                          }`}
                        >
                          <span className="font-serif text-lg font-medium">{item.label}</span>
                          <ArrowUpRight className="w-3.5 h-3.5 opacity-45" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-mono tracking-wider text-stone-400 dark:text-stone-500 mb-2">
                    {t(($) => $.nav.gardenGroup)}
                  </p>
                  <div className="divide-y divide-stone-200/60 dark:divide-stone-800/70">
                    {[
                      {
                        route: "photography" as RouteId,
                        label: t(($) => $.nav.photography),
                        desc: t(($) => $.nav.photographyDesc),
                      },
                      {
                        route: "cooking" as RouteId,
                        label: t(($) => $.nav.cooking),
                        desc: t(($) => $.nav.cookingDesc),
                      },
                      {
                        route: "music" as RouteId,
                        label: t(($) => $.nav.music),
                        desc: t(($) => $.nav.musicDesc),
                      },
                      {
                        route: "books" as RouteId,
                        label: t(($) => $.nav.books),
                        desc: t(($) => $.nav.booksDesc),
                      },
                      {
                        route: "games" as RouteId,
                        label: t(($) => $.nav.games),
                        desc: t(($) => $.nav.gamesDesc),
                      },
                      {
                        route: "cinema" as RouteId,
                        label: t(($) => $.nav.movies),
                        desc: t(($) => $.nav.moviesDesc),
                      },
                    ].map((space) => {
                      const active = currentRoute === space.route;
                      return (
                        <button
                          key={space.route}
                          type="button"
                          onClick={() => go(space.route)}
                          className={`w-full min-h-[44px] py-2.5 flex items-baseline justify-between gap-4 text-left transition-colors cursor-pointer ${
                            active
                              ? "text-[#A30000] dark:text-[#F87171]"
                              : "text-[#141414] dark:text-stone-200 hover:text-[#A30000] dark:hover:text-white"
                          }`}
                        >
                          <span className="text-sm font-medium shrink-0">{space.label}</span>
                          <span className="text-[11px] text-stone-400 dark:text-stone-500 truncate">
                            {space.desc}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-1 flex items-center gap-5 text-sm">
                  <button
                    type="button"
                    onClick={() => go("links")}
                    className={`min-h-[44px] inline-flex items-center gap-1 font-medium cursor-pointer ${
                      currentRoute === "links"
                        ? "text-[#A30000] dark:text-[#F87171]"
                        : "text-[#141414] dark:text-stone-200"
                    }`}
                  >
                    <span>{t(($) => $.nav.contact)}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 opacity-55" />
                  </button>
                  <button
                    type="button"
                    onClick={() => go("about")}
                    className={`min-h-[44px] inline-flex items-center font-medium cursor-pointer ${
                      currentRoute === "about"
                        ? "text-[#A30000] dark:text-[#F87171]"
                        : "text-stone-500 dark:text-stone-400"
                    }`}
                  >
                    {t(($) => $.nav.about)}
                  </button>
                </div>
              </div>

              <div className="px-6 py-3.5 border-t border-stone-200/70 dark:border-stone-800/80 flex items-center justify-between gap-2 shrink-0">
                <span className="text-[11px] font-mono text-stone-400 dark:text-stone-500">
                  zaujulio.com
                </span>
                <PreferencesControls
                  locale={locale}
                  onChangeLocale={onChangeLocale}
                  theme={theme}
                  onToggleTheme={onToggleTheme}
                  dropdownDirection="up"
                  minimal
                />
              </div>
            </motion.dialog>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
