import { Moon, Sun } from "lucide-react";

import { useT } from "@/i18n/v2Translations";
import type { Locale } from "@/lib/cmsAdapter";

import type { ThemeMode } from "./Header";

interface PreferencesControlsProps {
  locale: Locale;
  onChangeLocale: (next: Locale) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  forceDarkSurface?: boolean;
  dropdownDirection?: "up" | "down";
  minimal?: boolean;
}

export function PreferencesControls({
  locale,
  onChangeLocale,
  theme,
  onToggleTheme,
  forceDarkSurface = false,
  minimal = false,
}: PreferencesControlsProps) {
  const t = useT(locale);

  const controlSurface = minimal
    ? forceDarkSurface
      ? "border-transparent bg-transparent text-stone-400 hover:text-white hover:bg-white/[0.06]"
      : "border-transparent bg-transparent text-stone-500 dark:text-stone-400 hover:text-[#141414] dark:hover:text-white hover:bg-stone-200/50 dark:hover:bg-white/[0.06]"
    : forceDarkSurface
      ? "border-stone-700 bg-stone-900/70 text-stone-200 hover:border-stone-500 hover:text-white"
      : "border-stone-300 dark:border-stone-700 bg-[#FFFFFF] dark:bg-stone-900/80 text-stone-700 dark:text-stone-200 hover:border-stone-500 dark:hover:border-stone-500 hover:text-[#141414] dark:hover:text-white";

  const themeAria = theme === "dark" ? t.theme.switchToLight : t.theme.switchToDark;
  const nextLocale: Locale = locale === "pt" ? "en" : "pt";
  const localeAria =
    locale === "pt" ? "Trocar idioma para Inglês (EN)" : "Switch language to Portuguese (PT)";

  return (
    <div className={`flex items-center ${minimal ? "gap-1" : "gap-2"}`}>
      {/* Icon-only Theme Toggle */}
      <button
        type="button"
        data-testid="theme-toggle-btn"
        onClick={onToggleTheme}
        aria-label={themeAria}
        title={themeAria}
        className={`${
          minimal ? "w-8 h-8 rounded-md" : "w-9 h-9 rounded-lg border"
        } inline-flex items-center justify-center transition-colors cursor-pointer ${controlSurface}`}
      >
        {theme === "dark" ? (
          <Sun className="w-[15px] h-[15px]" />
        ) : (
          <Moon className="w-[15px] h-[15px]" />
        )}
      </button>

      {/* Acronym-only Language Switch (No Arrow) */}
      <button
        type="button"
        data-testid="locale-dropdown-trigger"
        onClick={() => onChangeLocale(nextLocale)}
        aria-label={localeAria}
        title={localeAria}
        className={`${
          minimal
            ? "h-8 min-w-[2rem] px-2 rounded-md text-[11px] tracking-wider"
            : "h-9 min-w-[2.25rem] px-2.5 rounded-lg border text-xs tracking-wider"
        } font-mono font-medium inline-flex items-center justify-center transition-colors cursor-pointer ${controlSurface}`}
      >
        {locale.toUpperCase()}
      </button>
    </div>
  );
}
