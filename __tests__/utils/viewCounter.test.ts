import { describe, expect, it } from "vitest";

import {
  computeCountryDensity,
  computeTotalViews,
  LocalViewCountStore,
  mergeViewCountMaps,
  normalizeCanonicalPath,
  parseUmamiCountryMetrics,
  parseUmamiPathMetrics,
  parseUmamiTotalViews,
  resolveUmamiApiBaseUrl,
  sanitizeEnvSecret,
  sanitizeTrackablePath,
} from "@/server/viewCounter";
import {
  formatCompactVisitCount,
  mergeProviderCounts,
  normalizeAnalyticsPath,
} from "@/utils/editorialAnalytics";
import {
  countryDensityToFillOpacity,
  resolveCountryAlpha2,
  resolveCountryDisplayName,
} from "@/utils/worldMapDensity";

describe("viewCounter & editorialAnalytics", () => {
  it("strips whitespace and accidental matching quotes from server env secrets", () => {
    expect(sanitizeEnvSecret("  umami_demo_token  ")).toBe("umami_demo_token");
    expect(sanitizeEnvSecret("'umami_demo_token'")).toBe("umami_demo_token");
    expect(sanitizeEnvSecret('"umami_demo_token"')).toBe("umami_demo_token");
    expect(sanitizeEnvSecret("")).toBe("");
    expect(sanitizeEnvSecret(undefined)).toBe("");
  });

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

  it("parses Umami total stats across v2 and v3 schemas and computes total site views", () => {
    expect(parseUmamiTotalViews({ pageviews: 1420, visitors: 506 })).toBe(1420);
    expect(parseUmamiTotalViews({ pageviews: { value: 980, prev: 120 } })).toBe(980);
    expect(parseUmamiTotalViews({ visitors: { value: 310 } })).toBe(310);
    expect(parseUmamiTotalViews(null)).toBe(0);

    expect(computeTotalViews({ "/": 25, "/articles/a": 10 }, 100)).toBe(100);
    expect(computeTotalViews({ "/": 80, "/articles/a": 45 }, 90)).toBe(125);
  });

  it("parses ISO country metrics and normalizes density monotonically into (0, 1]", () => {
    const countries = parseUmamiCountryMetrics([
      { x: "us", y: 279 },
      { x: "BR", y: 107 },
      { name: "SG", pageviews: 19, visitors: 19 },
      { x: "INVALID", y: 999 },
      { x: "FR", y: 0 },
      { x: "12", y: 10 },
    ]);

    expect(countries).toEqual({
      US: 279,
      BR: 107,
      SG: 19,
    });

    const density = computeCountryDensity(countries);
    expect(density.US).toBe(1);
    expect(density.BR).toBeGreaterThan(density.SG);
    expect(density.SG).toBeGreaterThan(0);
    expect(density.SG).toBeLessThan(1);
    expect(computeCountryDensity({})).toEqual({});
  });

  it("maps ISO numeric atlas IDs and scales fill opacity monotonically", () => {
    expect(resolveCountryAlpha2("840")).toBe("US");
    expect(resolveCountryAlpha2("076")).toBe("BR");
    expect(resolveCountryAlpha2(76)).toBe("BR");
    expect(resolveCountryAlpha2(undefined, "Kosovo")).toBe("XK");
    expect(resolveCountryAlpha2("999")).toBeNull();

    expect(countryDensityToFillOpacity(undefined)).toBe(0);
    expect(countryDensityToFillOpacity(0)).toBe(0);
    const low = countryDensityToFillOpacity(0.15);
    const mid = countryDensityToFillOpacity(0.5);
    const high = countryDensityToFillOpacity(1);
    expect(low).toBeGreaterThan(0.2);
    expect(mid).toBeGreaterThan(low);
    expect(high).toBeGreaterThan(mid);
    expect(high).toBeLessThanOrEqual(1);

    expect(resolveCountryDisplayName("BR", "Brazil", "pt")).toMatch(/Brasil/i);
    expect(resolveCountryDisplayName("US", "United States of America", "en")).toMatch(
      /United States/i,
    );
  });

  it("formats compact visit counts with locale-aware rounded suffixes (K, M/Mi, B/Bi, T/Tri)", () => {
    expect(formatCompactVisitCount(0, "en")).toBe("0");
    expect(formatCompactVisitCount(999, "en")).toBe("999");
    expect(formatCompactVisitCount(1_000, "en")).toBe("1K");
    expect(formatCompactVisitCount(1_376, "en")).toBe("1.4K");
    expect(formatCompactVisitCount(1_376, "pt")).toBe("1,4K");
    expect(formatCompactVisitCount(12_400, "pt")).toBe("12,4K");
    expect(formatCompactVisitCount(125_400, "en")).toBe("125K");
    expect(formatCompactVisitCount(999_950, "en")).toBe("1M");
    expect(formatCompactVisitCount(999_950, "pt")).toBe("1Mi");
    expect(formatCompactVisitCount(1_250_000, "en")).toBe("1.3M");
    expect(formatCompactVisitCount(1_250_000, "pt")).toBe("1,3Mi");
    expect(formatCompactVisitCount(2_400_000_000, "en")).toBe("2.4B");
    expect(formatCompactVisitCount(2_400_000_000, "pt")).toBe("2,4Bi");
    expect(formatCompactVisitCount(1_500_000_000_000, "pt")).toBe("1,5Tri");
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
