import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import sharp from "sharp";

import {
  GardenIllustration,
  type GardenSpaceId,
} from "../src/components/ilustrations/GardenIllustrations";

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;
export const OG_OUTPUT_DIR = resolve("public/og");

const INK_PRIMARY = "#F5F5F4";
const INK_SECONDARY = "#A8A29E";
const INK_MUTED = "#78716C";
const ACCENT_CRIMSON = "#C60000";
const BG_OBSIDIAN = "#0D0D0F";
const SURFACE_PLATE = "#131317";
const BORDER_HAIRLINE = "#27272A";

const FONT_SERIF_DISPLAY = "'Noto Serif Display', 'Noto Serif', Georgia, serif";
const FONT_SERIF = "'Noto Serif', Georgia, serif";
const FONT_MONO = "'JetBrains Mono', monospace";
const FONT_SANS = "'Noto Sans', sans-serif";

export interface OgSummary {
  generated: number;
  skipped: number;
  failed: number;
}

interface SpaceCardSpec {
  slug: GardenSpaceId;
  index: string;
  plateCode: string;
  title: string;
  titleSize?: number;
  subtitleLines: readonly string[];
  route: string;
}

const GARDEN_SPACE_SPECS: readonly SpaceCardSpec[] = [
  {
    slug: "articles",
    index: "01 / 07",
    plateCode: "FIG. 01 — EDITORIAL BROADSHEET",
    title: "Articles",
    subtitleLines: [
      "Engineering essays, deep dives,",
      "architecture notes, and technical",
      "reflections.",
    ],
    route: "zaujulio.com/articles",
  },
  {
    slug: "photography",
    index: "02 / 07",
    plateCode: "FIG. 02 — VIEWFINDER CONTACT SHEET",
    title: "Photography",
    titleSize: 56,
    subtitleLines: [
      "Visual diaries, street frames,",
      "light studies, and curated",
      "photo albums.",
    ],
    route: "zaujulio.com/photography",
  },
  {
    slug: "cooking",
    index: "03 / 07",
    plateCode: "FIG. 03 — KITCHEN TICKET ARCHIVE",
    title: "Cooking",
    subtitleLines: [
      "Tested kitchen recipes, comfort",
      "plates, breads, and seasonal",
      "experiments.",
    ],
    route: "zaujulio.com/cooking",
  },
  {
    slug: "music",
    index: "04 / 07",
    plateCode: "FIG. 04 — ANALOG TURNTABLE DECK",
    title: "Music",
    subtitleLines: [
      "Curated playlists, late-night",
      "listening sessions, and albums",
      "on heavy rotation.",
    ],
    route: "zaujulio.com/music",
  },
  {
    slug: "books",
    index: "05 / 07",
    plateCode: "FIG. 05 — READING ROOM SHELF",
    title: "Books",
    subtitleLines: [
      "Reading log, favorite editions,",
      "margin annotations, and",
      "literary picks.",
    ],
    route: "zaujulio.com/books",
  },
  {
    slug: "games",
    index: "06 / 07",
    plateCode: "FIG. 06 — CRT ARCADE DISPLAY",
    title: "Games",
    subtitleLines: [
      "Played catalog across platforms,",
      "indie gems, classics, and",
      "design notes.",
    ],
    route: "zaujulio.com/games",
  },
  {
    slug: "cinema",
    index: "07 / 07",
    plateCode: "FIG. 07 — 35MM PROJECTOR & SCOPE",
    title: "Cinema",
    subtitleLines: [
      "Films, series, visual storytelling,",
      "and personal ratings from the",
      "screening room.",
    ],
    route: "zaujulio.com/cinema",
  },
];

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

/**
 * Renders the real `<GardenIllustration space={...} />` React component to
 * clean SVG inner markup ready to be embedded inside a nested `<svg>`, with
 * `currentColor` resolved to warm ivory and all `<defs>` IDs namespaced so
 * multiple illustrations never collide on a shared canvas.
 */
function renderGardenInnerSvg(space: GardenSpaceId, scopePrefix: string): string {
  const raw = renderToStaticMarkup(createElement(GardenIllustration, { space }));
  const innerMatch = /^<svg[^>]*>([\s\S]*)<\/svg>$/.exec(raw.trim());
  if (!innerMatch) {
    throw new Error(`Unexpected SVG markup from GardenIllustration("${space}")`);
  }

  let inner = innerMatch[1];

  // Resolve CSS `currentColor` for librsvg (which does not inherit Tailwind text classes).
  inner = inner.replaceAll("currentColor", INK_PRIMARY);

  // Strip CSS class names (only used for browser animations) to keep SVG clean.
  inner = inner.replace(/\sclass="[^"]*"/g, "");

  // Namespace every id="..." and url(#...) so multiple embedded illustrations never collide.
  const ids = new Set<string>();
  for (const match of inner.matchAll(/\bid="([^"]+)"/g)) {
    ids.add(match[1]);
  }
  for (const id of ids) {
    const scoped = `${scopePrefix}-${id}`;
    inner = inner
      .replaceAll(`id="${id}"`, `id="${scoped}"`)
      .replaceAll(`url(#${id})`, `url(#${scoped})`)
      .replaceAll(`href="#${id}"`, `href="#${scoped}"`);
  }

  return inner;
}

function renderCardShell(options: {
  topRightLabel: string;
  topLeftSublabel: string;
  footerLeft: string;
  footerRight: string;
  body: string;
}): string {
  const { topRightLabel, topLeftSublabel, footerLeft, footerRight, body } = options;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_WIDTH}" height="${OG_HEIGHT}" viewBox="0 0 ${OG_WIDTH} ${OG_HEIGHT}">
  <defs>
    <pattern id="og-draft-grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="${INK_PRIMARY}" stroke-opacity="0.032" stroke-width="1" />
    </pattern>
    <radialGradient id="og-ambient-glow" cx="76%" cy="46%" r="58%">
      <stop offset="0%" stop-color="${ACCENT_CRIMSON}" stop-opacity="0.11" />
      <stop offset="55%" stop-color="#1E1B1A" stop-opacity="0.16" />
      <stop offset="100%" stop-color="${BG_OBSIDIAN}" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="og-plate-sheen" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${INK_PRIMARY}" stop-opacity="0.045" />
      <stop offset="100%" stop-color="${INK_PRIMARY}" stop-opacity="0.01" />
    </linearGradient>
  </defs>

  <!-- Canvas background -->
  <rect width="${OG_WIDTH}" height="${OG_HEIGHT}" fill="${BG_OBSIDIAN}" />
  <rect width="${OG_WIDTH}" height="${OG_HEIGHT}" fill="url(#og-draft-grid)" />
  <rect width="${OG_WIDTH}" height="${OG_HEIGHT}" fill="url(#og-ambient-glow)" />

  <!-- Outer architectural plate frame -->
  <rect x="28" y="28" width="1144" height="574" rx="8" fill="none" stroke="${BORDER_HAIRLINE}" stroke-width="1.25" />

  <!-- Corner registration ticks -->
  <path d="M 28 46 L 28 28 L 46 28" fill="none" stroke="${ACCENT_CRIMSON}" stroke-width="2" />
  <path d="M 1154 28 L 1172 28 L 1172 46" fill="none" stroke="${INK_PRIMARY}" stroke-opacity="0.35" stroke-width="1.5" />
  <path d="M 28 584 L 28 602 L 46 602" fill="none" stroke="${INK_PRIMARY}" stroke-opacity="0.35" stroke-width="1.5" />
  <path d="M 1154 602 L 1172 602 L 1172 584" fill="none" stroke="${ACCENT_CRIMSON}" stroke-width="2" />

  <!-- Header bar -->
  <line x1="28" y1="92" x2="1172" y2="92" stroke="${BORDER_HAIRLINE}" stroke-width="1" />
  <rect x="64" y="55" width="10" height="10" rx="1.5" fill="${ACCENT_CRIMSON}" />
  <text x="86" y="66" fill="${INK_PRIMARY}" font-family="${FONT_MONO}" font-size="15" font-weight="600" letter-spacing="2.6">ZAÚ JÚLIO</text>
  <text x="218" y="66" fill="${INK_MUTED}" font-family="${FONT_MONO}" font-size="14" letter-spacing="1.8">/  ${escapeXml(topLeftSublabel)}</text>
  <text x="1136" y="66" text-anchor="end" fill="${INK_SECONDARY}" font-family="${FONT_MONO}" font-size="14" letter-spacing="1.8">${escapeXml(topRightLabel)}</text>

  <!-- Main Stage -->
  ${body}

  <!-- Footer bar -->
  <line x1="28" y1="540" x2="1172" y2="540" stroke="${BORDER_HAIRLINE}" stroke-width="1" />
  <text x="64" y="576" fill="${INK_MUTED}" font-family="${FONT_SERIF}" font-style="italic" font-size="16">${escapeXml(footerLeft)}</text>
  <text x="1136" y="576" text-anchor="end" fill="${INK_SECONDARY}" font-family="${FONT_MONO}" font-size="14" letter-spacing="1.4">${escapeXml(footerRight)}</text>
</svg>`;
}

function renderRouteBadge(x: number, y: number, route: string): string {
  const badgeWidth = Math.max(210, route.length * 10.2 + 44);
  return `<g transform="translate(${x}, ${y})">
    <rect width="${badgeWidth}" height="38" rx="5" fill="${SURFACE_PLATE}" stroke="${BORDER_HAIRLINE}" stroke-width="1.25" />
    <circle cx="18" cy="19" r="3.5" fill="${ACCENT_CRIMSON}" />
    <text x="32" y="24" fill="${INK_PRIMARY}" font-family="${FONT_MONO}" font-size="15" font-weight="500">${escapeXml(route)}</text>
  </g>`;
}

function renderSpaceOgSvg(spec: SpaceCardSpec): string {
  const illustrationInner = renderGardenInnerSvg(spec.slug, `space-${spec.slug}`);

  const subtitleSvg = spec.subtitleLines
    .map(
      (line, idx) =>
        `<text x="64" y="${298 + idx * 32}" fill="${INK_SECONDARY}" font-family="${FONT_SANS}" font-size="21">${escapeXml(line)}</text>`,
    )
    .join("\n    ");

  const body = `
  <!-- Left Editorial Column -->
  <rect x="64" y="148" width="48" height="3.5" rx="1" fill="${ACCENT_CRIMSON}" />
  <text x="64" y="178" fill="${INK_MUTED}" font-family="${FONT_MONO}" font-size="13" letter-spacing="2.2">DIGITAL GARDEN · ${escapeXml(spec.index)}</text>
  <text x="64" y="248" fill="${INK_PRIMARY}" font-family="${FONT_SERIF_DISPLAY}" font-size="${spec.titleSize ?? 66}" font-weight="600">${escapeXml(spec.title)}</text>
  ${subtitleSvg}
  ${renderRouteBadge(64, 444, spec.route)}

  <!-- Right Framed Digital Garden Artwork Plate -->
  <g>
    <rect x="498" y="122" width="638" height="390" rx="8" fill="${SURFACE_PLATE}" stroke="${BORDER_HAIRLINE}" stroke-width="1.25" />
    <rect x="498" y="122" width="638" height="390" rx="8" fill="url(#og-plate-sheen)" />
    <line x1="498" y1="162" x2="1136" y2="162" stroke="${BORDER_HAIRLINE}" stroke-width="1" />
    <circle cx="518" cy="142" r="3.5" fill="${ACCENT_CRIMSON}" />
    <text x="534" y="147" fill="${INK_SECONDARY}" font-family="${FONT_MONO}" font-size="12.5" letter-spacing="1.6">${escapeXml(spec.plateCode)}</text>
    <text x="1116" y="147" text-anchor="end" fill="${INK_MUTED}" font-family="${FONT_MONO}" font-size="12" letter-spacing="1.2">640 × 320</text>
    <svg x="506" y="180" width="622" height="311" viewBox="0 0 640 320" fill="none" preserveAspectRatio="xMidYMid meet">
      ${illustrationInner}
    </svg>
  </g>`;

  return renderCardShell({
    topLeftSublabel: "DIGITAL GARDEN INDEX",
    topRightLabel: `${spec.index}  ·  ${spec.title.toUpperCase()}`,
    footerLeft: "Seven spaces, each with its own atmosphere",
    footerRight: "EN  ·  PT-BR",
    body,
  });
}

function renderHomeOgSvg(): string {
  interface MosaicTile {
    space: GardenSpaceId;
    label: string;
    x: number;
    y: number;
    w: number;
    h: number;
  }

  // Balanced 2 + 2 + 3 bento grid covering x=536..1136 (width 600) and y=118..514 (height 396)
  const tiles: readonly MosaicTile[] = [
    { space: "articles", label: "01 ARTICLES", x: 536, y: 118, w: 293, h: 122 },
    { space: "photography", label: "02 PHOTOGRAPHY", x: 843, y: 118, w: 293, h: 122 },
    { space: "cooking", label: "03 COOKING", x: 536, y: 254, w: 293, h: 122 },
    { space: "music", label: "04 MUSIC", x: 843, y: 254, w: 293, h: 122 },
    { space: "books", label: "05 BOOKS", x: 536, y: 390, w: 190, h: 124 },
    { space: "games", label: "06 GAMES", x: 741, y: 390, w: 190, h: 124 },
    { space: "cinema", label: "07 CINEMA", x: 946, y: 390, w: 190, h: 124 },
  ];

  const mosaicSvg = tiles
    .map((tile) => {
      const inner = renderGardenInnerSvg(tile.space, `home-${tile.space}`);
      const padX = 8;
      const svgY = tile.y + 24;
      const svgW = tile.w - padX * 2;
      const svgH = tile.h - 30;
      return `<g>
      <rect x="${tile.x}" y="${tile.y}" width="${tile.w}" height="${tile.h}" rx="6" fill="${SURFACE_PLATE}" stroke="${BORDER_HAIRLINE}" stroke-width="1.15" />
      <rect x="${tile.x}" y="${tile.y}" width="${tile.w}" height="${tile.h}" rx="6" fill="url(#og-plate-sheen)" />
      <circle cx="${tile.x + 14}" cy="${tile.y + 15}" r="2.5" fill="${ACCENT_CRIMSON}" />
      <text x="${tile.x + 24}" y="${tile.y + 19}" fill="${INK_SECONDARY}" font-family="${FONT_MONO}" font-size="10.5" letter-spacing="1.3">${escapeXml(tile.label)}</text>
      <svg x="${tile.x + padX}" y="${svgY}" width="${svgW}" height="${svgH}" viewBox="0 0 640 320" fill="none" preserveAspectRatio="xMidYMid meet">
        ${inner}
      </svg>
    </g>`;
    })
    .join("\n  ");

  const body = `
  <!-- Left Editorial Masthead -->
  <rect x="64" y="138" width="54" height="4" rx="1" fill="${ACCENT_CRIMSON}" />
  <text x="64" y="170" fill="${INK_SECONDARY}" font-family="${FONT_MONO}" font-size="13.5" letter-spacing="2.2">SOFTWARE ENGINEER</text>
  <text x="64" y="250" fill="${INK_PRIMARY}" font-family="${FONT_SERIF_DISPLAY}" font-size="76" font-weight="600">Zaú Júlio</text>

  <text x="64" y="302" fill="${INK_PRIMARY}" font-family="${FONT_SERIF}" font-style="italic" font-size="22">Digital Garden Index</text>
  <text x="64" y="340" fill="${INK_SECONDARY}" font-family="${FONT_SANS}" font-size="19.5">Seven spaces, each with its own</text>
  <text x="64" y="368" fill="${INK_SECONDARY}" font-family="${FONT_SANS}" font-size="19.5">atmosphere — writing, photos, recipes,</text>
  <text x="64" y="396" fill="${INK_SECONDARY}" font-family="${FONT_SANS}" font-size="19.5">music, books, games &amp; cinema.</text>

  ${renderRouteBadge(64, 444, "zaujulio.com")}

  <!-- Right 7-Space Digital Garden Mosaic -->
  ${mosaicSvg}`;

  return renderCardShell({
    topLeftSublabel: "PORTFOLIO & DIGITAL GARDEN",
    topRightLabel: "07 SPACES  ·  INDEX",
    footerLeft: "Full-stack engineering, machine learning, and creative side projects",
    footerRight: "EN  ·  PT-BR",
    body,
  });
}

function renderReviewsOgSvg(): string {
  const booksInner = renderGardenInnerSvg("books", "reviews-books");
  const gamesInner = renderGardenInnerSvg("games", "reviews-games");
  const cinemaInner = renderGardenInnerSvg("cinema", "reviews-cinema");

  const body = `
  <!-- Left Editorial Column -->
  <rect x="64" y="148" width="48" height="3.5" rx="1" fill="${ACCENT_CRIMSON}" />
  <text x="64" y="178" fill="${INK_MUTED}" font-family="${FONT_MONO}" font-size="13" letter-spacing="2.2">CRITICAL ARCHIVE</text>
  <text x="64" y="248" fill="${INK_PRIMARY}" font-family="${FONT_SERIF_DISPLAY}" font-size="66" font-weight="600">Reviews</text>
  <text x="64" y="298" fill="${INK_SECONDARY}" font-family="${FONT_SANS}" font-size="21">Long-form notes, ratings, and</text>
  <text x="64" y="330" fill="${INK_SECONDARY}" font-family="${FONT_SANS}" font-size="21">reflections across books, games,</text>
  <text x="64" y="362" fill="${INK_SECONDARY}" font-family="${FONT_SANS}" font-size="21">and cinema.</text>
  ${renderRouteBadge(64, 444, "zaujulio.com/reviews")}

  <!-- Right Curated Trio of Books, Games & Cinema Illustrations -->
  <g>
    <rect x="526" y="122" width="610" height="190" rx="8" fill="${SURFACE_PLATE}" stroke="${BORDER_HAIRLINE}" stroke-width="1.25" />
    <circle cx="546" cy="144" r="3" fill="${ACCENT_CRIMSON}" />
    <text x="560" y="148" fill="${INK_SECONDARY}" font-family="${FONT_MONO}" font-size="11.5" letter-spacing="1.5">CINEMA  ·  SCREENING NOTES</text>
    <svg x="542" y="156" width="578" height="148" viewBox="0 0 640 320" fill="none" preserveAspectRatio="xMidYMid meet">
      ${cinemaInner}
    </svg>

    <rect x="526" y="328" width="297" height="184" rx="8" fill="${SURFACE_PLATE}" stroke="${BORDER_HAIRLINE}" stroke-width="1.25" />
    <circle cx="546" cy="350" r="3" fill="${ACCENT_CRIMSON}" />
    <text x="560" y="354" fill="${INK_SECONDARY}" font-family="${FONT_MONO}" font-size="11.5" letter-spacing="1.5">BOOKS</text>
    <svg x="536" y="364" width="277" height="138" viewBox="0 0 640 320" fill="none" preserveAspectRatio="xMidYMid meet">
      ${booksInner}
    </svg>

    <rect x="839" y="328" width="297" height="184" rx="8" fill="${SURFACE_PLATE}" stroke="${BORDER_HAIRLINE}" stroke-width="1.25" />
    <circle cx="859" cy="350" r="3" fill="${ACCENT_CRIMSON}" />
    <text x="873" y="354" fill="${INK_SECONDARY}" font-family="${FONT_MONO}" font-size="11.5" letter-spacing="1.5">GAMES</text>
    <svg x="849" y="364" width="277" height="138" viewBox="0 0 640 320" fill="none" preserveAspectRatio="xMidYMid meet">
      ${gamesInner}
    </svg>
  </g>`;

  return renderCardShell({
    topLeftSublabel: "DIGITAL GARDEN INDEX",
    topRightLabel: "ARCHIVE  ·  REVIEWS",
    footerLeft: "Seven spaces, each with its own atmosphere",
    footerRight: "EN  ·  PT-BR",
    body,
  });
}

function renderAboutOgSvg(): string {
  const articlesInner = renderGardenInnerSvg("articles", "about-articles");
  const photoInner = renderGardenInnerSvg("photography", "about-photo");

  const body = `
  <!-- Left Editorial Column -->
  <rect x="64" y="148" width="48" height="3.5" rx="1" fill="${ACCENT_CRIMSON}" />
  <text x="64" y="178" fill="${INK_MUTED}" font-family="${FONT_MONO}" font-size="13" letter-spacing="2.2">COLOPHON &amp; ARCHITECTURE</text>
  <text x="64" y="248" fill="${INK_PRIMARY}" font-family="${FONT_SERIF_DISPLAY}" font-size="66" font-weight="600">About</text>
  <text x="64" y="298" fill="${INK_SECONDARY}" font-family="${FONT_SANS}" font-size="21">How this digital garden is built,</text>
  <text x="64" y="330" fill="${INK_SECONDARY}" font-family="${FONT_SANS}" font-size="21">the tools behind it, and the</text>
  <text x="64" y="362" fill="${INK_SECONDARY}" font-family="${FONT_SANS}" font-size="21">engineering craft inside.</text>
  ${renderRouteBadge(64, 444, "zaujulio.com/about")}

  <!-- Right Colophon Spec Sheet -->
  <g>
    <rect x="526" y="122" width="610" height="390" rx="8" fill="${SURFACE_PLATE}" stroke="${BORDER_HAIRLINE}" stroke-width="1.25" />
    <line x1="526" y1="164" x2="1136" y2="164" stroke="${BORDER_HAIRLINE}" stroke-width="1" />
    <circle cx="546" cy="143" r="3.5" fill="${ACCENT_CRIMSON}" />
    <text x="562" y="148" fill="${INK_SECONDARY}" font-family="${FONT_MONO}" font-size="12.5" letter-spacing="1.6">COLOPHON  ·  SYSTEM BLUEPRINT</text>
    <text x="1116" y="148" text-anchor="end" fill="${INK_MUTED}" font-family="${FONT_MONO}" font-size="12">SPEC v2</text>

    <!-- Upper spec rows -->
    <text x="556" y="204" fill="${INK_MUTED}" font-family="${FONT_MONO}" font-size="12" letter-spacing="1.4">RUNTIME</text>
    <text x="720" y="204" fill="${INK_PRIMARY}" font-family="${FONT_MONO}" font-size="14">Vike · React 19 · Bun · Hono</text>
    <line x1="556" y1="222" x2="1106" y2="222" stroke="${BORDER_HAIRLINE}" stroke-width="1" />

    <text x="556" y="254" fill="${INK_MUTED}" font-family="${FONT_MONO}" font-size="12" letter-spacing="1.4">CONTENT</text>
    <text x="720" y="254" fill="${INK_PRIMARY}" font-family="${FONT_MONO}" font-size="14">HyperDown FTS5 · HyperJson</text>
    <line x1="556" y1="272" x2="1106" y2="272" stroke="${BORDER_HAIRLINE}" stroke-width="1" />

    <text x="556" y="304" fill="${INK_MUTED}" font-family="${FONT_MONO}" font-size="12" letter-spacing="1.4">LOCALES</text>
    <text x="720" y="304" fill="${INK_PRIMARY}" font-family="${FONT_MONO}" font-size="14">English (/) · Português (/pt)</text>
    <line x1="556" y1="322" x2="1106" y2="322" stroke="${BORDER_HAIRLINE}" stroke-width="1" />

    <!-- Dual miniature Garden Plates -->
    <rect x="556" y="344" width="265" height="140" rx="6" fill="${BG_OBSIDIAN}" stroke="${BORDER_HAIRLINE}" stroke-width="1" />
    <svg x="564" y="352" width="249" height="124" viewBox="0 0 640 320" fill="none" preserveAspectRatio="xMidYMid meet">
      ${articlesInner}
    </svg>

    <rect x="841" y="344" width="265" height="140" rx="6" fill="${BG_OBSIDIAN}" stroke="${BORDER_HAIRLINE}" stroke-width="1" />
    <svg x="849" y="352" width="249" height="124" viewBox="0 0 640 320" fill="none" preserveAspectRatio="xMidYMid meet">
      ${photoInner}
    </svg>
  </g>`;

  return renderCardShell({
    topLeftSublabel: "COLOPHON",
    topRightLabel: "SITE  ·  ABOUT",
    footerLeft: "Built with care as a long-term personal archive",
    footerRight: "EN  ·  PT-BR",
    body,
  });
}

function renderLinksOgSvg(): string {
  const nodes = [
    { label: "GITHUB", sub: "@ZauJulio", x: 610, y: 215 },
    { label: "LINKEDIN", sub: "/in/zaujulio", x: 1020, y: 215 },
    { label: "ARTICLES", sub: "/articles", x: 585, y: 330 },
    { label: "MUSIC", sub: "/music", x: 1045, y: 330 },
    { label: "PHOTOGRAPHY", sub: "/photography", x: 635, y: 445 },
    { label: "COOKING", sub: "/cooking", x: 995, y: 445 },
  ] as const;

  const linesSvg = nodes
    .map(
      (n) =>
        `<line x1="815" y1="330" x2="${n.x}" y2="${n.y}" stroke="${INK_PRIMARY}" stroke-opacity="0.22" stroke-width="1.25" stroke-dasharray="4 4" />`,
    )
    .join("\n    ");

  const nodesSvg = nodes
    .map(
      (n) => `<g transform="translate(${n.x - 74}, ${n.y - 26})">
      <rect width="148" height="52" rx="6" fill="${BG_OBSIDIAN}" stroke="${BORDER_HAIRLINE}" stroke-width="1.25" />
      <circle cx="14" cy="18" r="2.8" fill="${ACCENT_CRIMSON}" />
      <text x="24" y="22" fill="${INK_PRIMARY}" font-family="${FONT_MONO}" font-size="11.5" font-weight="600" letter-spacing="1">${escapeXml(n.label)}</text>
      <text x="14" y="40" fill="${INK_MUTED}" font-family="${FONT_MONO}" font-size="11">${escapeXml(n.sub)}</text>
    </g>`,
    )
    .join("\n    ");

  const body = `
  <!-- Left Editorial Column -->
  <rect x="64" y="148" width="48" height="3.5" rx="1" fill="${ACCENT_CRIMSON}" />
  <text x="64" y="178" fill="${INK_MUTED}" font-family="${FONT_MONO}" font-size="13" letter-spacing="2.2">DIRECTORY</text>
  <text x="64" y="248" fill="${INK_PRIMARY}" font-family="${FONT_SERIF_DISPLAY}" font-size="66" font-weight="600">Links</text>
  <text x="64" y="298" fill="${INK_SECONDARY}" font-family="${FONT_SANS}" font-size="21">All profiles, repositories, social</text>
  <text x="64" y="330" fill="${INK_SECONDARY}" font-family="${FONT_SANS}" font-size="21">channels, and garden spaces</text>
  <text x="64" y="362" fill="${INK_SECONDARY}" font-family="${FONT_SANS}" font-size="21">in one place.</text>
  ${renderRouteBadge(64, 444, "zaujulio.com/links")}

  <!-- Right Editorial Constellation Plate -->
  <g>
    <rect x="498" y="122" width="638" height="390" rx="8" fill="${SURFACE_PLATE}" stroke="${BORDER_HAIRLINE}" stroke-width="1.25" />
    <line x1="498" y1="162" x2="1136" y2="162" stroke="${BORDER_HAIRLINE}" stroke-width="1" />
    <circle cx="518" cy="142" r="3.5" fill="${ACCENT_CRIMSON}" />
    <text x="534" y="147" fill="${INK_SECONDARY}" font-family="${FONT_MONO}" font-size="12.5" letter-spacing="1.6">HUB  ·  @ZAUJULIO</text>

    <!-- Concentric radar rings -->
    <circle cx="815" cy="330" r="140" fill="none" stroke="${INK_PRIMARY}" stroke-opacity="0.06" stroke-width="1" />
    <circle cx="815" cy="330" r="88" fill="none" stroke="${INK_PRIMARY}" stroke-opacity="0.09" stroke-width="1" />
    ${linesSvg}
    ${nodesSvg}

    <!-- Central identity medallion -->
    <circle cx="815" cy="330" r="46" fill="${BG_OBSIDIAN}" stroke="${ACCENT_CRIMSON}" stroke-width="2" />
    <text x="815" y="327" text-anchor="middle" fill="${INK_PRIMARY}" font-family="${FONT_SERIF_DISPLAY}" font-size="26" font-weight="600">ZJ</text>
    <text x="815" y="346" text-anchor="middle" fill="${INK_SECONDARY}" font-family="${FONT_MONO}" font-size="10" letter-spacing="1.2">INDEX</text>
  </g>`;

  return renderCardShell({
    topLeftSublabel: "CONNECT",
    topRightLabel: "@ZAUJULIO  ·  LINKS",
    footerLeft: "Software Engineer — all links in one place",
    footerRight: "EN  ·  PT-BR",
    body,
  });
}

function renderAccessibilityOgSvg(): string {
  const body = `
  <!-- Left Editorial Column -->
  <rect x="64" y="148" width="48" height="3.5" rx="1" fill="${ACCENT_CRIMSON}" />
  <text x="64" y="178" fill="${INK_MUTED}" font-family="${FONT_MONO}" font-size="13" letter-spacing="2.2">INCLUSIVE DESIGN</text>
  <text x="64" y="248" fill="${INK_PRIMARY}" font-family="${FONT_SERIF_DISPLAY}" font-size="56" font-weight="600">Accessibility</text>
  <text x="64" y="298" fill="${INK_SECONDARY}" font-family="${FONT_SANS}" font-size="21">Keyboard navigation, high-contrast</text>
  <text x="64" y="330" fill="${INK_SECONDARY}" font-family="${FONT_SANS}" font-size="21">light &amp; dark palettes, semantic</text>
  <text x="64" y="362" fill="${INK_SECONDARY}" font-family="${FONT_SANS}" font-size="21">markup, and reduced motion.</text>
  ${renderRouteBadge(64, 444, "zaujulio.com/accessibility")}

  <!-- Right Accessibility Drafting Spec Plate -->
  <g>
    <rect x="526" y="122" width="610" height="390" rx="8" fill="${SURFACE_PLATE}" stroke="${BORDER_HAIRLINE}" stroke-width="1.25" />
    <line x1="526" y1="164" x2="1136" y2="164" stroke="${BORDER_HAIRLINE}" stroke-width="1" />
    <circle cx="546" cy="143" r="3.5" fill="${ACCENT_CRIMSON}" />
    <text x="562" y="148" fill="${INK_SECONDARY}" font-family="${FONT_MONO}" font-size="12.5" letter-spacing="1.6">WCAG  ·  CONTRAST &amp; KEYBOARD SPEC</text>

    <!-- Typographic contrast plate -->
    <rect x="556" y="192" width="266" height="134" rx="6" fill="${BG_OBSIDIAN}" stroke="${BORDER_HAIRLINE}" stroke-width="1.25" />
    <text x="580" y="268" fill="${INK_PRIMARY}" font-family="${FONT_SERIF_DISPLAY}" font-size="68" font-weight="600">Aa</text>
    <text x="692" y="236" fill="${INK_PRIMARY}" font-family="${FONT_MONO}" font-size="14" font-weight="600">17.8 : 1</text>
    <text x="692" y="258" fill="${INK_SECONDARY}" font-family="${FONT_MONO}" font-size="11.5">DARK INK</text>
    <rect x="692" y="272" width="54" height="22" rx="3" fill="${ACCENT_CRIMSON}" />
    <text x="719" y="287" text-anchor="middle" fill="${INK_PRIMARY}" font-family="${FONT_MONO}" font-size="11.5" font-weight="600">AAA</text>

    <!-- Light theme contrast plate -->
    <rect x="840" y="192" width="266" height="134" rx="6" fill="#F6F4EF" stroke="${BORDER_HAIRLINE}" stroke-width="1.25" />
    <text x="864" y="268" fill="#141414" font-family="${FONT_SERIF_DISPLAY}" font-size="68" font-weight="600">Aa</text>
    <text x="976" y="236" fill="#141414" font-family="${FONT_MONO}" font-size="14" font-weight="600">16.9 : 1</text>
    <text x="976" y="258" fill="#57534E" font-family="${FONT_MONO}" font-size="11.5">LIGHT INK</text>
    <rect x="976" y="272" width="54" height="22" rx="3" fill="${ACCENT_CRIMSON}" />
    <text x="1003" y="287" text-anchor="middle" fill="${INK_PRIMARY}" font-family="${FONT_MONO}" font-size="11.5" font-weight="600">AAA</text>

    <!-- Keyboard & Reduced Motion row -->
    <rect x="556" y="348" width="550" height="134" rx="6" fill="${BG_OBSIDIAN}" stroke="${BORDER_HAIRLINE}" stroke-width="1.25" />
    <text x="580" y="382" fill="${INK_MUTED}" font-family="${FONT_MONO}" font-size="11.5" letter-spacing="1.4">KEYBOARD FOCUS  ·  SKIP LINKS  ·  REDUCED MOTION</text>

    <!-- Keycaps -->
    <rect x="580" y="402" width="78" height="48" rx="6" fill="${SURFACE_PLATE}" stroke="${ACCENT_CRIMSON}" stroke-width="1.75" />
    <text x="619" y="431" text-anchor="middle" fill="${INK_PRIMARY}" font-family="${FONT_MONO}" font-size="14" font-weight="600">TAB</text>

    <rect x="674" y="402" width="96" height="48" rx="6" fill="${SURFACE_PLATE}" stroke="${BORDER_HAIRLINE}" stroke-width="1.25" />
    <text x="722" y="431" text-anchor="middle" fill="${INK_PRIMARY}" font-family="${FONT_MONO}" font-size="14">ENTER</text>

    <rect x="786" y="402" width="74" height="48" rx="6" fill="${SURFACE_PLATE}" stroke="${BORDER_HAIRLINE}" stroke-width="1.25" />
    <text x="823" y="431" text-anchor="middle" fill="${INK_PRIMARY}" font-family="${FONT_MONO}" font-size="14">ESC</text>

    <text x="886" y="422" fill="${INK_PRIMARY}" font-family="${FONT_MONO}" font-size="12.5">prefers-reduced-motion</text>
    <text x="886" y="443" fill="${INK_SECONDARY}" font-family="${FONT_MONO}" font-size="11.5">honored across all SVGs</text>
  </g>`;

  return renderCardShell({
    topLeftSublabel: "STATEMENT",
    topRightLabel: "A11Y  ·  STANDARD",
    footerLeft: "Readable, navigable, and respectful of user preferences",
    footerRight: "EN  ·  PT-BR",
    body,
  });
}

export function buildAllOgSvgs(): Record<string, string> {
  const entries: Record<string, string> = {
    home: renderHomeOgSvg(),
    reviews: renderReviewsOgSvg(),
    about: renderAboutOgSvg(),
    links: renderLinksOgSvg(),
    accessibility: renderAccessibilityOgSvg(),
  };

  for (const spec of GARDEN_SPACE_SPECS) {
    entries[spec.slug] = renderSpaceOgSvg(spec);
  }

  return entries;
}

export async function generateAllOgImages(options?: { force?: boolean }): Promise<OgSummary> {
  const force = options?.force ?? process.env.FORCE_REGENERATE_OG === "1";
  const summary: OgSummary = { generated: 0, skipped: 0, failed: 0 };

  mkdirSync(OG_OUTPUT_DIR, { recursive: true });

  const svgs = buildAllOgSvgs();

  for (const [slug, svg] of Object.entries(svgs)) {
    const dest = join(OG_OUTPUT_DIR, `${slug}.png`);
    if (!force && existsSync(dest)) {
      summary.skipped += 1;
      continue;
    }

    try {
      const pngBuffer = await sharp(Buffer.from(svg, "utf8"), { density: 144 })
        .resize(OG_WIDTH, OG_HEIGHT, { fit: "fill" })
        .png({ compressionLevel: 9, palette: false })
        .toBuffer();

      writeFileSync(dest, pngBuffer);
      summary.generated += 1;
    } catch (error) {
      summary.failed += 1;
      process.stderr.write(
        `[og] failed to render ${slug}.png: ${error instanceof Error ? error.message : String(error)}\n`,
      );
    }
  }

  return summary;
}

if (import.meta.main) {
  const force = process.argv.includes("--force");
  const summary = await generateAllOgImages({ force });
  process.stdout.write(
    `[og] generated=${summary.generated} skipped=${summary.skipped} failed=${summary.failed}\n`,
  );
  if (summary.failed > 0) process.exit(1);
}
