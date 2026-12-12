import type { ArticleMeta } from "@indago/hyper-down";

export type EditorialDeskId = "arquitetura" | "bastidores" | "ciencia" | "produto" | "guias";

export const EDITORIAL_DESK_IDS: readonly EditorialDeskId[] = [
  "arquitetura",
  "bastidores",
  "ciencia",
  "produto",
  "guias",
] as const;

export function isEditorialDeskId(value: string): value is EditorialDeskId {
  return (EDITORIAL_DESK_IDS as readonly string[]).includes(value);
}

export function resolveArticleDesks(meta: Pick<ArticleMeta, "desks" | "tags">): EditorialDeskId[] {
  const fromMeta = (meta.desks ?? []).filter(isEditorialDeskId);
  if (fromMeta.length > 0) return fromMeta;

  const lowerTags = (meta.tags ?? []).map((t) => t.toLowerCase());
  const desks: EditorialDeskId[] = [];
  if (lowerTags.some((t) => t.includes("tutorial") || t.includes("getting started"))) {
    desks.push("guias");
  }
  if (lowerTags.some((t) => t.includes("machine learning") || t.includes("math") || t === "ai")) {
    desks.push("ciencia");
  }
  if (lowerTags.some((t) => t.includes("sqlite") || t.includes("ssr") || t.includes("vike"))) {
    desks.push("arquitetura");
  }
  return desks.length > 0 ? desks : ["bastidores"];
}

export function filterArticles<
  T extends Pick<
    ArticleMeta,
    "slug" | "title" | "description" | "tags" | "categories" | "desks" | "date"
  >,
>(articles: T[], query: string, filterKey: string | null): T[] {
  const q = query.trim().toLowerCase();
  return articles
    .filter((article) => {
      if (filterKey) {
        const keyLower = filterKey.toLowerCase();
        const desks = resolveArticleDesks(article);
        const matchesDesk = desks.some((d) => d.toLowerCase() === keyLower);
        const matchesTag = (article.tags ?? []).some((t) => t.toLowerCase() === keyLower);
        if (!matchesDesk && !matchesTag) return false;
      }
      if (!q) return true;
      const haystack = [
        article.title,
        article.description ?? "",
        ...(article.tags ?? []),
        ...(article.categories ?? []),
        ...(article.desks ?? []),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    })
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
}
