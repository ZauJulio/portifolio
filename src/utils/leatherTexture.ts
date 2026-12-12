export interface LeatherStyleConfig {
  id: "saddle" | "calfskin" | "morocco" | "vellum";
  label: string;
  textureUrl: string;
  backgroundSize: string;
  lightOpacity: number;
  darkOpacity: number;
}

/**
 * Four smooth, fine-grained real-world CC0 bookbinding leather textures
 * sourced from Poly Haven (brown_leather, fabric_leather_01, fabric_leather_02, leather_white)
 * and normalized into silky neutral-gray seamless WebP tiles in /public/textures/.
 */
export const LEATHER_STYLES: Record<LeatherStyleConfig["id"], LeatherStyleConfig> = {
  saddle: {
    id: "saddle",
    label: "Smooth Saddle Leather",
    textureUrl: 'url("/textures/leather-saddle.webp")',
    backgroundSize: "210px 210px",
    lightOpacity: 0.16,
    darkOpacity: 0.34,
  },
  calfskin: {
    id: "calfskin",
    label: "Fine Bookbinding Calfskin",
    textureUrl: 'url("/textures/leather-calfskin.webp")',
    backgroundSize: "185px 185px",
    lightOpacity: 0.15,
    darkOpacity: 0.32,
  },
  morocco: {
    id: "morocco",
    label: "Soft Morocco Grain",
    textureUrl: 'url("/textures/leather-morocco.webp")',
    backgroundSize: "195px 195px",
    lightOpacity: 0.14,
    darkOpacity: 0.3,
  },
  vellum: {
    id: "vellum",
    label: "Silky Vellum Kidskin",
    textureUrl: 'url("/textures/leather-vellum.webp")',
    backgroundSize: "220px 220px",
    lightOpacity: 0.18,
    darkOpacity: 0.34,
  },
};

const BOOK_LEATHER_ASSIGNMENT: Record<string, LeatherStyleConfig["id"]> = {
  "harry-potter": "morocco",
  divergent: "saddle",
  "the-hunger-games": "vellum",
  dracula: "calfskin",
  "1984": "vellum",
};

const STYLE_CYCLE: LeatherStyleConfig["id"][] = ["calfskin", "saddle", "morocco", "vellum"];

export function getBookLeatherStyle(bookId: string, fallbackIndex = 0): LeatherStyleConfig {
  const assigned =
    BOOK_LEATHER_ASSIGNMENT[bookId] || STYLE_CYCLE[fallbackIndex % STYLE_CYCLE.length];
  return LEATHER_STYLES[assigned];
}
