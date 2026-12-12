import { describe, expect, it } from "vitest";

import {
  clampPanOffset,
  clampZoom,
  formatZoomPercent,
  MAX_ZOOM,
  MIN_ZOOM,
  stepZoom,
  wheelZoom,
} from "@/components/mdx/zoomUtils";
import {
  collectAncestors,
  collectBranchIds,
  findSectionTitle,
  flattenSections,
  normalizeTocSections,
} from "@/components/navigation/articleTocUtils";

import type { SectionNode } from "@indago/hyper-down";

const SAMPLE_TREE: SectionNode[] = [
  {
    id: "intro",
    title: "Introduction",
    level: 2,
    bold: false,
    badges: [],
    children: [],
  },
  {
    id: "engine",
    title: "HyperDown Engine",
    level: 2,
    bold: false,
    badges: [],
    children: [
      {
        id: "indexing",
        title: "Indexing Pipeline",
        level: 3,
        bold: false,
        badges: [],
        children: [
          {
            id: "fts5",
            title: "SQLite FTS5",
            level: 4,
            bold: true,
            badges: [],
            children: [],
          },
        ],
      },
    ],
  },
];

describe("articleTocUtils", () => {
  it("unwraps a redundant single H1 root wrapper while preserving multi-root trees", () => {
    const wrapped: SectionNode[] = [
      {
        id: "doc-title",
        title: "Document Title",
        level: 1,
        bold: false,
        badges: [],
        children: SAMPLE_TREE,
      },
    ];
    expect(normalizeTocSections(wrapped)).toEqual(SAMPLE_TREE);
    expect(normalizeTocSections(SAMPLE_TREE)).toEqual(SAMPLE_TREE);
  });

  it("flattens nested sections in depth-first order with depth metadata", () => {
    const flat = flattenSections(SAMPLE_TREE);
    expect(flat.map((n) => [n.id, n.depth, n.hasChildren])).toEqual([
      ["intro", 0, false],
      ["engine", 0, true],
      ["indexing", 1, true],
      ["fts5", 2, false],
    ]);
  });

  it("collects ancestor IDs for deeply nested targets and branch IDs", () => {
    const ancestors = collectAncestors(SAMPLE_TREE, (node) => node.id === "fts5");
    expect([...ancestors]).toEqual(["engine", "indexing"]);

    const branches = collectBranchIds(SAMPLE_TREE);
    expect([...branches]).toEqual(["engine", "indexing"]);
  });

  it("resolves section titles by ID anywhere in the tree", () => {
    expect(findSectionTitle(SAMPLE_TREE, "fts5")).toBe("SQLite FTS5");
    expect(findSectionTitle(SAMPLE_TREE, "missing")).toBeUndefined();
  });
});

describe("zoomUtils", () => {
  it("clamps and steps zoom levels within valid bounds", () => {
    expect(clampZoom(0.2)).toBe(MIN_ZOOM);
    expect(clampZoom(10)).toBe(MAX_ZOOM);
    expect(stepZoom(1, 1)).toBe(1.5);
    expect(stepZoom(1, -1)).toBe(MIN_ZOOM);
    expect(stepZoom(4, 1)).toBe(MAX_ZOOM);
    expect(formatZoomPercent(2.5)).toBe("250%");
  });

  it("scales smoothly on wheel events", () => {
    expect(wheelZoom(1, -100)).toBeGreaterThan(1);
    expect(wheelZoom(2, 100)).toBeLessThan(2);
    expect(wheelZoom(1, 100)).toBe(MIN_ZOOM);
  });

  it("clamps pan offsets to viewport bounds and resets at 1x", () => {
    expect(clampPanOffset({ x: 120, y: -90 }, 1, 1000, 800)).toEqual({ x: 0, y: 0 });
    expect(clampPanOffset({ x: 999, y: -999 }, 2, 1000, 800)).toEqual({ x: 500, y: -400 });
    expect(clampPanOffset({ x: 120, y: -80 }, 2, 1000, 800)).toEqual({ x: 120, y: -80 });
  });
});
