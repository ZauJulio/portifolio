import { articleRepository } from "@hyper-down/content/article/builder";
import { recipeRepository } from "@hyper-down/content/recipe/builder";
import { reviewRepository } from "@hyper-down/content/review/builder";
import vike from "@vikejs/hono";
import { Hono } from "hono";

import { rankArticlesForQuery } from "@/utils/hyperdownSearch";

import { getAllViewCounts, recordPathView } from "./viewCounter";
import { fetchYouTubePlaylistTracks, isValidPlaylistId } from "./youtubePlaylist";

// Hono host for the Vike app (https://vike.dev/hono). SSG covers most routes;
// when this server runs, Vike re-runs each page's `+data` hook server-side on
// navigation — that is the live SSR search powering the article/recipe/review
// listing pages before redirecting to a (prerendered) detail page.
function getApp() {
  const app = new Hono();

  // Unified HyperDown SQLite FTS5 search endpoint powering every search bar:
  //   ?scope=articles (default)  matching articles (full meta) + section hits
  //   ?scope=articles&slug=<s>   "this page" (#) mode: section hits within one article
  //   ?scope=reviews             full-text search across reviews (optional &type=book|movie|game)
  //   ?scope=recipes             full-text search across recipes (ingredients, steps, metadata)
  //   &locale=<en|pt-BR>         scope returned rows to a DB locale
  app.get("/api/search", async (c) => {
    const scope = (c.req.query("scope") ?? "articles").trim().toLowerCase();
    const q = (c.req.query("q") ?? "").trim();
    const slug = c.req.query("slug") || undefined;
    const locale = c.req.query("locale") || undefined;
    const type = c.req.query("type") || undefined;

    if (scope === "reviews") {
      if (!q) return c.json({ items: [], total: 0 });
      const res = await reviewRepository.search({
        searchQuery: q,
        locale,
        filters: type && type !== "all" ? { type } : {},
        sort: { sortBy: "date", sortDir: "desc" },
        pagination: { page: 1, pageSize: 30 },
      });
      return c.json({ items: res.results, total: res.results.length });
    }

    if (scope === "recipes") {
      if (!q) return c.json({ items: [], total: 0 });
      const res = await recipeRepository.search({
        searchQuery: q,
        locale,
        pagination: { page: 1, pageSize: 30 },
      });
      return c.json({ items: res.results, total: res.results.length });
    }

    if (!q) return c.json({ pages: [], items: [], sections: [] });

    if (slug) {
      const sections = await articleRepository.searchSections({
        searchQuery: q,
        locale,
        slug,
        limit: 30,
      });
      return c.json({ pages: [], items: [], sections });
    }

    const [pages, sections] = await Promise.all([
      articleRepository.search({
        searchQuery: q,
        locale,
        sort: { sortBy: "date", sortDir: "desc" },
        pagination: { page: 1, pageSize: 20 },
      }),
      articleRepository.searchSections({ searchQuery: q, locale, limit: 12 }),
    ]);

    const ranked = rankArticlesForQuery(pages.results, q);

    return c.json({
      pages: ranked.map((p) => ({ slug: p.slug, title: p.title, locale: p.locale })),
      items: ranked,
      sections,
    });
  });

  // Server-side YouTube playlist resolver — fetches tracklists for `/music` without
  // exposing or requiring a client-side API key.
  app.get("/api/youtube/playlist", async (c) => {
    const list = (c.req.query("list") ?? "").trim();
    if (!isValidPlaylistId(list)) {
      return c.json({ tracks: [], error: "Invalid playlist ID" }, 400);
    }

    const tracks = await fetchYouTubePlaylistTracks(list);
    return c.json({ tracks });
  });

  // Server-side page view counter — aggregates Umami Cloud / local counts
  // and records visits cleanly without exposing server credentials to the browser.
  app.get("/api/views", async (c) => {
    c.header("Cache-Control", "no-store");
    const data = await getAllViewCounts();
    return c.json(data);
  });

  app.post("/api/views", async (c) => {
    c.header("Cache-Control", "no-store");
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: "Invalid JSON body" }, 400);
    }

    const rawPath =
      body && typeof body === "object" && "path" in body
        ? (body as { path?: unknown }).path
        : undefined;
    const result = await recordPathView(rawPath);
    if (!result) {
      return c.json({ error: "Invalid path" }, 400);
    }

    return c.json(result);
  });

  vike(app);
  return app;
}

export const app = getApp();
