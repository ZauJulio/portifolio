import { describe, expect, it } from "vitest";

import {
  buildHyperdownSearchUrl,
  parseArticleSearchQuery,
  rankArticlesForQuery,
  toCanonicalLocale,
} from "@/utils/hyperdownSearch";

describe("hyperdownSearch helpers", () => {
  it("maps app locales to canonical HyperDown DB locales", () => {
    expect(toCanonicalLocale("en")).toBe("en");
    expect(toCanonicalLocale("pt")).toBe("pt-BR");
  });

  it("parses leading # queries as in-page section searches", () => {
    expect(parseArticleSearchQuery("#matrix")).toEqual({
      inPageOnly: true,
      term: "matrix",
    });
    expect(parseArticleSearchQuery("  #  u-matrix  ")).toEqual({
      inPageOnly: true,
      term: "u-matrix",
    });
    expect(parseArticleSearchQuery("kohonen")).toEqual({
      inPageOnly: false,
      term: "kohonen",
    });
    expect(parseArticleSearchQuery("   ")).toEqual({
      inPageOnly: false,
      term: "",
    });
  });

  it("builds scoped /api/search URLs for articles, reviews, and recipes", () => {
    expect(
      buildHyperdownSearchUrl({
        scope: "articles",
        query: "som",
        locale: "en",
      }),
    ).toBe("/api/search?scope=articles&q=som&locale=en");

    expect(
      buildHyperdownSearchUrl({
        scope: "articles",
        query: "matrix",
        locale: "pt",
        slug: "building-a-som-from-scratch",
      }),
    ).toBe("/api/search?scope=articles&q=matrix&locale=pt-BR&slug=building-a-som-from-scratch");

    expect(
      buildHyperdownSearchUrl({
        scope: "reviews",
        query: "orwell",
        locale: "en",
        type: "book",
      }),
    ).toBe("/api/search?scope=reviews&q=orwell&locale=en&type=book");

    expect(
      buildHyperdownSearchUrl({
        scope: "reviews",
        query: "orwell",
        locale: "en",
        type: "all",
      }),
    ).toBe("/api/search?scope=reviews&q=orwell&locale=en");

    expect(
      buildHyperdownSearchUrl({
        scope: "recipes",
        query: "catupiry",
        locale: "pt",
      }),
    ).toBe("/api/search?scope=recipes&q=catupiry&locale=pt-BR");
  });

  it("ranks exact title/tag/slug matches ahead of newer body-only prefix matches", () => {
    const items = [
      {
        slug: "building-zerowhats",
        title: "Building ZeroWhats: Rust, Tauri, and the Case Against Bundling a Browser",
        description: "A desktop client built with Rust and Tauri.",
        tags: ["Tauri", "Rust"],
        date: "2026-07-09",
      },
      {
        slug: "building-a-som-from-scratch",
        title: "ZSOM: A Production-Ready Self-Organizing Map in Pure NumPy",
        description: "A deep dive into SOM and NumPy.",
        tags: ["Python", "SOM", "NumPy"],
        date: "2026-06-13",
      },
      {
        slug: "building-this-portfolio",
        title: "Building This Portfolio",
        description: "Vike and SQLite.",
        tags: ["Vike", "SQLite"],
        date: "2026-06-12",
      },
    ];

    const ranked = rankArticlesForQuery(items, "som");
    expect(ranked.map((item) => item.slug)).toEqual([
      "building-a-som-from-scratch",
      "building-zerowhats",
      "building-this-portfolio",
    ]);
  });
});
