import { describe, expect, it } from "vitest";

import {
  LocalViewCountStore,
  mergeViewCountMaps,
  normalizeCanonicalPath,
  parseUmamiPathMetrics,
  resolveUmamiApiBaseUrl,
  sanitizeTrackablePath,
} from "@/server/viewCounter";
import { mergeProviderCounts, normalizeAnalyticsPath } from "@/utils/editorialAnalytics";

describe("viewCounter & editorialAnalytics", () => {
  it("resolves private and cloud Umami API base URLs and blocks unsafe hosts", () => {
    expect(resolveUmamiApiBaseUrl()).toBe("https://umami-two-topaz.vercel.app/api");
    expect(
      resolveUmamiApiBaseUrl(undefined, "https://umami-za-jlios-projects.vercel.app/script.js"),
    ).toBe("https://umami-za-jlios-projects.vercel.app/api");
    expect(resolveUmamiApiBaseUrl("https://umami-two-topaz.vercel.app/api/")).toBe(
      "https://umami-two-topaz.vercel.app/api",
    );
    expect(resolveUmamiApiBaseUrl("https://api.umami.is/v1")).toBe("https://api.umami.is/v1");
    expect(resolveUmamiApiBaseUrl("http://umami-two-topaz.vercel.app")).toBeNull();
    expect(resolveUmamiApiBaseUrl("https://127.0.0.1/api")).toBeNull();
    expect(resolveUmamiApiBaseUrl("https://169.254.169.254/latest")).toBeNull();
    expect(resolveUmamiApiBaseUrl("https://localhost:3000")).toBeNull();
  });

  it("normalizes paths and strips /pt locale prefixes consistently", () => {
    expect(normalizeCanonicalPath("/articles/building-zerowhats/")).toBe(
      "/articles/building-zerowhats",
    );
    expect(normalizeCanonicalPath("/pt/articles/building-zerowhats")).toBe(
      "/articles/building-zerowhats",
    );
    expect(
      normalizeCanonicalPath("https://zaujulio.com/pt/articles/building-zerowhats?ref=x#top"),
    ).toBe("/articles/building-zerowhats");
    expect(normalizeCanonicalPath("/pt")).toBe("/");
    expect(normalizeCanonicalPath("/pt/")).toBe("/");

    expect(normalizeAnalyticsPath("/pt/articles/building-a-som-from-scratch/")).toBe(
      "/articles/building-a-som-from-scratch",
    );
    expect(normalizeAnalyticsPath("/pt")).toBe("/");
  });

  it("sanitizes untrusted paths and blocks invalid or traversal inputs", () => {
    expect(sanitizeTrackablePath("/articles/building-zerowhats")).toBe(
      "/articles/building-zerowhats",
    );
    expect(sanitizeTrackablePath("/pt/reviews/disco-elysium")).toBe("/reviews/disco-elysium");
    expect(sanitizeTrackablePath("/")).toBe("/");
    expect(sanitizeTrackablePath("")).toBeNull();
    expect(sanitizeTrackablePath(null)).toBeNull();
    expect(sanitizeTrackablePath(42)).toBeNull();
    expect(sanitizeTrackablePath("/articles/../etc/passwd")).toBeNull();
    expect(sanitizeTrackablePath("/articles/bad\npath")).toBeNull();
    expect(sanitizeTrackablePath(`/${"a".repeat(250)}`)).toBeNull();
  });

  it("sums EN and PT Umami metrics onto the same canonical path (expanded & standard formats)", () => {
    const standardCounts = parseUmamiPathMetrics([
      { x: "/articles/building-zerowhats", y: 12 },
      { x: "/pt/articles/building-zerowhats", y: 8 },
      { x: "/pt/", y: 20 },
      { x: "/", y: 30 },
      { x: "/invalid/../path", y: 99 },
      { x: "/articles/zero", y: 0 },
    ]);

    expect(standardCounts).toEqual({
      "/articles/building-zerowhats": 20,
      "/": 50,
    });

    const expandedCounts = parseUmamiPathMetrics([
      { name: "/articles/building-zerowhats", pageviews: 25, visitors: 14 },
      { name: "/pt/articles/building-zerowhats", pageviews: 17, visitors: 9 },
      { name: "/pt/cooking/ramen/", pageviews: 6, visitors: 4 },
    ]);

    expect(expandedCounts).toEqual({
      "/articles/building-zerowhats": 42,
      "/cooking/ramen": 6,
    });
  });

  it("merges provider maps using the maximum known count per canonical path", () => {
    expect(
      mergeViewCountMaps(
        { "/articles/building-zerowhats": 4, "/reviews/dune": 2 },
        { "/pt/articles/building-zerowhats": 9, "/cooking/ramen": 5 },
      ),
    ).toEqual({
      "/articles/building-zerowhats": 9,
      "/reviews/dune": 2,
      "/cooking/ramen": 5,
    });

    expect(
      mergeProviderCounts(
        { "/pt/articles/building-zerowhats": 7 },
        { "/articles/building-zerowhats": 3, "/articles/zsom": 2 },
      ),
    ).toEqual({
      "/articles/building-zerowhats": 7,
      "/articles/zsom": 2,
    });
  });

  it("increments and reads view counts in LocalViewCountStore", async () => {
    const store = new LocalViewCountStore(null);

    const first = await store.increment("/pt/articles/building-zerowhats");
    const second = await store.increment("/articles/building-zerowhats");
    const invalid = await store.increment("/../secret");

    expect(first).toEqual({ path: "/articles/building-zerowhats", count: 1 });
    expect(second).toEqual({ path: "/articles/building-zerowhats", count: 2 });
    expect(invalid).toBeNull();

    await store.syncCount("/articles/building-zerowhats", 10);
    expect(await store.getAll()).toEqual({
      "/articles/building-zerowhats": 10,
    });
  });
});
