import { describe, expect, it } from "vitest";

import { getBookLeatherStyle } from "@/components/3d/BookExhibitionStage/leather";
import { getRecipeHandwritingCadence, parseRecipeMarkdown } from "@/utils/recipeKitchen";
import { getThumbnailSrc } from "@/utils/thumbnailUrl";
import { extractYouTubeVideoId, getYouTubePosterUrl } from "@/utils/youtube";

import {
  getRealFileLastmod,
  resolveSourceFilesForRoute,
} from "../../scripts/update-sitemap-lastmod";

describe("getThumbnailSrc", () => {
  it("maps local raster assets under photos, covers, and recipes to webp thumbs", () => {
    expect(getThumbnailSrc("/photos/trips/sunset-3x2.jpg")).toBe(
      "/thumbs/photos/trips/sunset-3x2.webp",
    );
    expect(getThumbnailSrc("/covers/undertale.jpg")).toBe("/thumbs/covers/undertale.webp");
    expect(getThumbnailSrc("/covers/channels/veritasium.jpg")).toBe(
      "/thumbs/covers/channels/veritasium.webp",
    );
    expect(getThumbnailSrc("/recipes/pizza.png?v=2")).toBe("/thumbs/recipes/pizza.webp?v=2");
  });

  it("leaves SVGs, external URLs, empty values, and existing thumb paths unchanged", () => {
    expect(getThumbnailSrc("/covers/article-fallback.svg")).toBe("/covers/article-fallback.svg");
    expect(getThumbnailSrc("https://example.com/photo.jpg")).toBe("https://example.com/photo.jpg");
    expect(getThumbnailSrc("/thumbs/covers/1984.webp")).toBe("/thumbs/covers/1984.webp");
    expect(getThumbnailSrc("")).toBe("");
    expect(getThumbnailSrc(null)).toBe("");
  });
});

describe("YouTube helpers", () => {
  it("extracts video IDs from watch, youtu.be, embed, and shorts URLs", () => {
    expect(extractYouTubeVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe(
      "dQw4w9WgXcQ",
    );
    expect(extractYouTubeVideoId("https://youtu.be/1Hojv0m3TqA?si=test")).toBe("1Hojv0m3TqA");
    expect(extractYouTubeVideoId("https://www.youtube.com/embed/abcDEF_1234")).toBe("abcDEF_1234");
    expect(extractYouTubeVideoId("https://youtube.com/shorts/xyz12345678")).toBe("xyz12345678");
    expect(extractYouTubeVideoId("https://example.com/not-youtube")).toBeNull();
    expect(extractYouTubeVideoId(null)).toBeNull();
  });

  it("builds a valid YouTube poster URL", () => {
    expect(getYouTubePosterUrl("1Hojv0m3TqA")).toBe(
      "https://i.ytimg.com/vi/1Hojv0m3TqA/hqdefault.jpg",
    );
  });
});

describe("recipeKitchen helpers", () => {
  it("strips standalone <br /> tags and empty blockquote lines so Chef Notes never renders blank items", () => {
    const md = [
      "## Ingredients",
      "- 2 eggs",
      "- <br />",
      "## Instructions",
      "1. Mix well",
      "<br />",
      "## Chef Notes",
      "> <br />",
      ">",
      "-   ",
    ].join("\n");

    const parsed = parseRecipeMarkdown(md);
    expect(parsed.ingredientGroups[0]?.items).toEqual(["2 eggs"]);
    expect(parsed.steps[0]?.items).toEqual(["Mix well"]);
    expect(parsed.tips).toEqual([]);
  });

  it("assigns distinct handwriting cadences across recipes", () => {
    const slugs = [
      "bechamel-sauce",
      "chicken-catupiry-pancakes",
      "chocolate-flan-cake",
      "slow-fermentation-pizza",
    ];
    const cadences = slugs.map((slug, idx) => getRecipeHandwritingCadence(slug, idx));
    const uniqueTitleDurations = new Set(cadences.map((c) => c.titleDuration));
    expect(uniqueTitleDurations.size).toBeGreaterThanOrEqual(3);
  });
});

describe("getBookLeatherStyle", () => {
  it("assigns 5 distinct bindings and spine styles to the 5 catalog books", () => {
    const ids = ["harry-potter", "divergent", "the-hunger-games", "dracula", "1984"];
    const styles = ids.map((id, idx) => getBookLeatherStyle(id, idx));

    expect(new Set(styles.map((s) => s.id)).size).toBe(5);
    expect(new Set(styles.map((s) => s.spineStyle)).size).toBe(5);
    expect(new Set(styles.map((s) => s.textureUrl)).size).toBe(5);
  });
});

describe("sitemap lastmod resolver", () => {
  it("resolves /cinema and /pt/cinema to localized movie catalog and CinemaPage", () => {
    expect(resolveSourceFilesForRoute("/cinema")).toContain("content/movies/en/movies.json");
    expect(resolveSourceFilesForRoute("/cinema")).toContain("src/views/CinemaPage.tsx");
    expect(resolveSourceFilesForRoute("/pt/cinema")).toContain("content/movies/pt-BR/movies.json");
  });

  it("reads real modification dates for existing files and directories", () => {
    const fileDate = getRealFileLastmod("content/movies/en/movies.json");
    const dirDate = getRealFileLastmod("content/article/en");
    expect(fileDate).toBeInstanceOf(Date);
    expect(dirDate).toBeInstanceOf(Date);
    expect(getRealFileLastmod("content/does-not-exist.json")).toBeNull();
  });
});
