import type { Locale } from "@/i18n";

export function getExperienceYears(
  startYear = 2017,
  currentYear = new Date().getFullYear(),
): number {
  return Math.max(1, currentYear - startYear);
}

export function formatDateShort(isoDate?: string, locale: Locale = "pt"): string {
  if (!isoDate) return "";
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return isoDate;
  const [, year, month, day] = match;
  const monthsPt = [
    "jan",
    "fev",
    "mar",
    "abr",
    "mai",
    "jun",
    "jul",
    "ago",
    "set",
    "out",
    "nov",
    "dez",
  ];
  const monthsEn = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const idx = Math.max(0, Math.min(11, parseInt(month, 10) - 1));
  if (locale === "en") {
    return `${monthsEn[idx]} ${parseInt(day, 10)}, ${year}`;
  }
  return `${parseInt(day, 10)} ${monthsPt[idx]} ${year}`;
}

const PLATFORM_LABELS: Record<string, string> = {
  steam: "Steam",
  "epic-games": "Epic Games",
  gog: "GOG",
  nintendo: "Nintendo",
  playstation: "PlayStation",
  psn: "PlayStation",
  xbox: "Xbox",
  youtube: "YouTube",
  "prime-video": "Prime Video",
  prime: "Prime Video",
  "apple-tv": "Apple TV+",
  "hbo-max": "Max",
  netflix: "Netflix",
  crunchyroll: "Crunchyroll",
  imdb: "IMDb",
  letterboxd: "Letterboxd",
  mal: "MyAnimeList",
  myanimelist: "MyAnimeList",
  amazon: "Amazon",
  kindle: "Kindle",
  goodreads: "Goodreads",
};

export function formatPlatformLabel(platform: string, locale: Locale = "pt"): string {
  const key = platform.toLowerCase();
  return PLATFORM_LABELS[key] || platform || (locale === "en" ? "Link" : "Acessar");
}
