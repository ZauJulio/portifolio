import type { Locale } from "@/i18n";

export type HyperdownSearchScope = "articles" | "reviews" | "recipes";

export interface ParsedArticleQuery {
  inPageOnly: boolean;
  term: string;
}

export interface HyperdownPageHit {
  slug: string;
  title: string;
  locale?: string;
}

export interface HyperdownSectionHit {
  slug: string;
  headingId: string;
  title: string;
  level: number;
}

export interface ArticleSearchResponse {
  pages: HyperdownPageHit[];
  sections: HyperdownSectionHit[];
}

/** Converts app route locale (`en` | `pt`) to HyperDown DB canonical locale (`en` | `pt-BR`). */
export function toCanonicalLocale(locale: Locale): "en" | "pt-BR" {
  return locale === "pt" ? "pt-BR" : "en";
}

/**
 * Parses an article search query: a leading `#` restricts the query to headings
 * inside the current article (`inPageOnly: true`), matching HyperDown's `#` mode.
 */
export function parseArticleSearchQuery(raw: string): ParsedArticleQuery {
  const trimmed = raw.trim();
  if (trimmed.startsWith("#")) {
    return {
      inPageOnly: true,
      term: trimmed.slice(1).trim(),
    };
  }
  return {
    inPageOnly: false,
    term: trimmed,
  };
}

/**
 * Builds the `/api/search` URL for any HyperDown collection (`articles`, `reviews`, `recipes`).
 */
export function buildHyperdownSearchUrl(params: {
  scope: HyperdownSearchScope;
  query: string;
  locale: Locale;
  slug?: string;
  type?: string;
}): string {
  const sp = new URLSearchParams();
  sp.set("scope", params.scope);
  sp.set("q", params.query.trim());
  sp.set("locale", toCanonicalLocale(params.locale));
  if (params.slug) sp.set("slug", params.slug);
  if (params.type && params.type !== "all") sp.set("type", params.type);
  return `/api/search?${sp.toString()}`;
}
