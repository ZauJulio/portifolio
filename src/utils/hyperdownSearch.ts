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

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

interface RankableArticle {
  slug: string;
  title: string;
  description?: string | null;
  tags?: string[] | null;
  categories?: string[] | null;
  desks?: string[] | null;
  date?: string | null;
}

/**
 * Ranks HyperDown FTS5 article search results by metadata relevance so exact
 * title/tag/slug matches (e.g. `q=som` -> ZSOM) always appear ahead of incidental
 * body-only prefix hits (`some`/`something`), breaking ties by newest date.
 */
export function rankArticlesForQuery<T extends RankableArticle>(items: T[], rawQuery: string): T[] {
  const terms = rawQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);

  if (terms.length === 0 || items.length <= 1) return items;

  const scoreItem = (item: T): number => {
    const title = (item.title ?? "").toLowerCase();
    const description = (item.description ?? "").toLowerCase();
    const slug = (item.slug ?? "").toLowerCase();
    const slugParts = slug.split(/[-_/]+/).filter(Boolean);
    const tags = (item.tags ?? []).map((t) => t.toLowerCase());
    const extra = [...(item.categories ?? []), ...(item.desks ?? [])].map((v) => v.toLowerCase());

    let score = 0;
    for (const term of terms) {
      const wordRe = new RegExp(`\\b${escapeRegExp(term)}\\b`, "i");
      if (wordRe.test(title)) score += 100;
      else if (title.includes(term)) score += 50;

      if (tags.some((t) => t === term || wordRe.test(t))) score += 90;
      else if (tags.some((t) => t.includes(term))) score += 40;

      if (slugParts.includes(term)) score += 80;
      else if (slug.includes(term)) score += 30;

      if (wordRe.test(description)) score += 35;
      else if (description.includes(term)) score += 15;

      if (extra.some((v) => v === term || v.includes(term))) score += 20;
    }
    return score;
  };

  return [...items].sort((a, b) => {
    const diff = scoreItem(b) - scoreItem(a);
    if (diff !== 0) return diff;
    return (b.date ?? "").localeCompare(a.date ?? "");
  });
}
