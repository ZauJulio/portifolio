import { existsSync } from "node:fs";
import { resolve } from "node:path";

import sharp from "sharp";
import { describe, expect, it } from "vitest";

import {
  absoluteAsset,
  COVER_FALLBACK,
  OG_FALLBACK_IMAGE,
  OG_IMAGE_HEIGHT,
  OG_IMAGE_WIDTH,
  resolveSectionOgMeta,
  SITE_URL,
} from "@/lib/seo";

const TOP_LEVEL_SECTIONS = [
  ["/", "home"],
  ["/articles", "articles"],
  ["/photography", "photography"],
  ["/cooking", "cooking"],
  ["/music", "music"],
  ["/books", "books"],
  ["/games", "games"],
  ["/cinema", "cinema"],
  ["/reviews", "reviews"],
  ["/about", "about"],
  ["/links", "links"],
  ["/accessibility", "accessibility"],
] as const;

describe("resolveSectionOgMeta", () => {
  it("resolves dedicated 1200x630 hero OG images for home and all top-level sections", () => {
    for (const [path, section] of TOP_LEVEL_SECTIONS) {
      const en = resolveSectionOgMeta(path, "en");
      const pt = resolveSectionOgMeta(path, "pt");

      expect(en.section).toBe(section);
      expect(en.image).toBe(`${SITE_URL}/og/${section}.png`);
      expect(en.hasDedicatedDetailHead).toBe(false);
      expect(en.title.length).toBeGreaterThan(0);
      expect(en.description.length).toBeGreaterThan(0);
      expect(en.alt.length).toBeGreaterThan(0);

      expect(pt.section).toBe(section);
      expect(pt.image).toBe(`${SITE_URL}/og/${section}.png`);
      expect(pt.hasDedicatedDetailHead).toBe(false);
      expect(pt.description).not.toBe(en.description);
    }
  });

  it("handles trailing slashes cleanly without misclassifying top-level routes", () => {
    const articles = resolveSectionOgMeta("/articles/", "en");
    expect(articles.section).toBe("articles");
    expect(articles.image).toBe(`${SITE_URL}/og/articles.png`);
    expect(articles.hasDedicatedDetailHead).toBe(false);
  });

  it("flags specific item detail routes so root +Head never duplicates og:image", () => {
    const detailPaths = [
      "/articles/building-zerowhats",
      "/cooking/tiramisu",
      "/music/1",
      "/photography/ab-01",
      "/books/1984",
      "/games/undertale",
      "/reviews/1984-review",
    ];

    for (const path of detailPaths) {
      const meta = resolveSectionOgMeta(path, "en");
      expect(meta.hasDedicatedDetailHead).toBe(true);
    }
  });

  it("keeps section hero OG fallback for nested routes without a dedicated +Head", () => {
    const photoDetail = resolveSectionOgMeta("/photography/ab-01/photo-1", "en");
    expect(photoDetail.section).toBe("photography");
    expect(photoDetail.image).toBe(`${SITE_URL}/og/photography.png`);
    expect(photoDetail.hasDedicatedDetailHead).toBe(false);

    const cinemaDetail = resolveSectionOgMeta("/cinema/interstellar", "en");
    expect(cinemaDetail.section).toBe("cinema");
    expect(cinemaDetail.image).toBe(`${SITE_URL}/og/cinema.png`);
    expect(cinemaDetail.hasDedicatedDetailHead).toBe(false);
  });
});

describe("OG image fallbacks and generated PNG assets", () => {
  it("uses raster /og/*.png assets instead of SVGs for all OG fallbacks", () => {
    expect(OG_FALLBACK_IMAGE).toBe(`${SITE_URL}/og/home.png`);

    for (const fallback of Object.values(COVER_FALLBACK)) {
      expect(fallback.startsWith("/og/")).toBe(true);
      expect(fallback.endsWith(".png")).toBe(true);
      expect(absoluteAsset(undefined, fallback)).toBe(`${SITE_URL}${fallback}`);
    }
  });

  it("ships valid 1200x630 PNG hero images in public/og for every section", async () => {
    for (const [, section] of TOP_LEVEL_SECTIONS) {
      const filePath = resolve("public/og", `${section}.png`);
      expect(existsSync(filePath)).toBe(true);

      const metadata = await sharp(filePath).metadata();
      expect(metadata.format).toBe("png");
      expect(metadata.width).toBe(OG_IMAGE_WIDTH);
      expect(metadata.height).toBe(OG_IMAGE_HEIGHT);
    }
  });
});
