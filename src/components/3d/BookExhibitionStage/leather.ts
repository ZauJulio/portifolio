export type BookBindingId = "saddle" | "calfskin" | "morocco" | "vellum" | "buckram";

export type BookSpineStyle =
  | "classic-hubs"
  | "double-band"
  | "cloth-minimal"
  | "medallion"
  | "ribbed-edition";

export type BookEdgeFinish = "gilded" | "cream" | "deckled" | "archival" | "antique";

export interface BookPbrSpec {
  roughness: number;
  metalness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  sheen: number;
  sheenRoughness: number;
  bumpScale: number;
  repeat: [number, number];
  edgeColor: string;
  edgeMetalness: number;
  edgeRoughness: number;
  foilColor: string;
  ribbonColor: string;
}

export interface LeatherStyleConfig {
  id: BookBindingId;
  label: string;
  textureUrl: string;
  backgroundSize: string;
  lightOpacity: number;
  darkOpacity: number;
  spineStyle: BookSpineStyle;
  edgeFinish: BookEdgeFinish;
  pbr: BookPbrSpec;
}

// Fine woven linen bookcloth pattern (data URI SVG) for crisp tactile contrast against leather volumes
const BUCKRAM_SVG_DATA_URI = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12">
    <rect width="12" height="12" fill="#808080"/>
    <path d="M0 2H12M0 6H12M0 10H12" stroke="#9e9e9e" stroke-width="1"/>
    <path d="M2 0V12M6 0V12M10 0V12" stroke="#626262" stroke-width="1"/>
    <rect x="1" y="1" width="2" height="2" fill="#b4b4b4" opacity="0.55"/>
    <rect x="7" y="5" width="2" height="2" fill="#b4b4b4" opacity="0.55"/>
    <rect x="5" y="9" width="2" height="2" fill="#525252" opacity="0.5"/>
  </svg>`,
)}")`;

/**
 * Five distinct tactile bookbinding finishes (4 CC0 leather grains + woven linen buckram cloth),
 * each paired with unique PBR roughness/clearcoat/bump values, spine tooling, and fore-edge styling.
 */
export const LEATHER_STYLES: Record<BookBindingId, LeatherStyleConfig> = {
  morocco: {
    id: "morocco",
    label: "Pebbled Morocco Goatskin",
    textureUrl: 'url("/textures/leather-morocco.webp")',
    backgroundSize: "155px 155px",
    lightOpacity: 0.28,
    darkOpacity: 0.48,
    spineStyle: "classic-hubs",
    edgeFinish: "gilded",
    pbr: {
      roughness: 0.66,
      metalness: 0.04,
      clearcoat: 0.14,
      clearcoatRoughness: 0.52,
      sheen: 0.42,
      sheenRoughness: 0.68,
      bumpScale: 0.048,
      repeat: [2.8, 3.8],
      edgeColor: "#e4cf98",
      edgeMetalness: 0.38,
      edgeRoughness: 0.42,
      foilColor: "#d6b26e",
      ribbonColor: "#8f1d24",
    },
  },
  saddle: {
    id: "saddle",
    label: "Burnished Saddle Leather",
    textureUrl: 'url("/textures/leather-saddle.webp")',
    backgroundSize: "235px 235px",
    lightOpacity: 0.26,
    darkOpacity: 0.46,
    spineStyle: "double-band",
    edgeFinish: "cream",
    pbr: {
      roughness: 0.46,
      metalness: 0.06,
      clearcoat: 0.34,
      clearcoatRoughness: 0.32,
      sheen: 0.24,
      sheenRoughness: 0.55,
      bumpScale: 0.032,
      repeat: [1.6, 2.2],
      edgeColor: "#efe9dc",
      edgeMetalness: 0.02,
      edgeRoughness: 0.88,
      foilColor: "#c8a97e",
      ribbonColor: "#b8451e",
    },
  },
  buckram: {
    id: "buckram",
    label: "Woven Archival Buckram Cloth",
    textureUrl: BUCKRAM_SVG_DATA_URI,
    backgroundSize: "14px 14px",
    lightOpacity: 0.22,
    darkOpacity: 0.34,
    spineStyle: "cloth-minimal",
    edgeFinish: "archival",
    pbr: {
      roughness: 0.86,
      metalness: 0.0,
      clearcoat: 0.02,
      clearcoatRoughness: 0.9,
      sheen: 0.65,
      sheenRoughness: 0.82,
      bumpScale: 0.022,
      repeat: [7.5, 10.5],
      edgeColor: "#e9e6de",
      edgeMetalness: 0.0,
      edgeRoughness: 0.94,
      foilColor: "#e0c482",
      ribbonColor: "#d95d1e",
    },
  },
  calfskin: {
    id: "calfskin",
    label: "Polished Victorian Calfskin",
    textureUrl: 'url("/textures/leather-calfskin.webp")',
    backgroundSize: "140px 140px",
    lightOpacity: 0.25,
    darkOpacity: 0.44,
    spineStyle: "medallion",
    edgeFinish: "antique",
    pbr: {
      roughness: 0.38,
      metalness: 0.08,
      clearcoat: 0.45,
      clearcoatRoughness: 0.24,
      sheen: 0.3,
      sheenRoughness: 0.48,
      bumpScale: 0.024,
      repeat: [2.4, 3.2],
      edgeColor: "#dfd0b4",
      edgeMetalness: 0.04,
      edgeRoughness: 0.86,
      foilColor: "#cfa45b",
      ribbonColor: "#9e0b16",
    },
  },
  vellum: {
    id: "vellum",
    label: "Matte Archival Vellum",
    textureUrl: 'url("/textures/leather-vellum.webp")',
    backgroundSize: "215px 215px",
    lightOpacity: 0.3,
    darkOpacity: 0.48,
    spineStyle: "ribbed-edition",
    edgeFinish: "deckled",
    pbr: {
      roughness: 0.74,
      metalness: 0.02,
      clearcoat: 0.08,
      clearcoatRoughness: 0.68,
      sheen: 0.48,
      sheenRoughness: 0.72,
      bumpScale: 0.038,
      repeat: [1.9, 2.6],
      edgeColor: "#e6dfd1",
      edgeMetalness: 0.0,
      edgeRoughness: 0.92,
      foilColor: "#b8b4aa",
      ribbonColor: "#c60000",
    },
  },
};

const BOOK_LEATHER_ASSIGNMENT: Record<string, BookBindingId> = {
  "harry-potter": "morocco",
  divergent: "saddle",
  "the-hunger-games": "buckram",
  dracula: "calfskin",
  "1984": "vellum",
};

const STYLE_CYCLE: BookBindingId[] = ["morocco", "saddle", "buckram", "calfskin", "vellum"];

export function getBookLeatherStyle(bookId: string, fallbackIndex = 0): LeatherStyleConfig {
  const assigned =
    BOOK_LEATHER_ASSIGNMENT[bookId] || STYLE_CYCLE[fallbackIndex % STYLE_CYCLE.length];
  return LEATHER_STYLES[assigned];
}
