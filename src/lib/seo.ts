import { I18N, type Locale } from "@/i18n";

// Origin without a trailing slash. Driven by `VITE_SITE_URL`; falls back to the
// production origin so prerendered canonical/OG/JSON-LD URLs stay absolute even
// when the env var is unset at build time. Single source of truth for the
// production domain — keep it off the legacy `zaujulio.com.br` host, which
// 308-redirects here (a canonical pointing at a redirect blocks indexing).
export const SITE_URL = (import.meta.env.VITE_SITE_URL || "https://zaujulio.com").replace(
  /\/$/,
  "",
);

export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;
export const OG_IMAGE_TYPE = "image/png";

/** Absolute URL for `logicalPath` (locale-free, no query) in `locale`. */
export function absoluteUrl(locale: Locale, logicalPath: string): string {
  const prefix = I18N.locales[locale].routePrefix;
  const localized = logicalPath === "/" ? prefix || "/" : `${prefix}${logicalPath}`;
  return `${SITE_URL}${localized}`;
}

// Sitewide `og:image` fallback — the generated 1200×630 Digital Garden Index
// hero card (replaces the old square logo / missing tag that made scrapers
// grab article thumbnails from the page body).
export const OG_FALLBACK_IMAGE = `${SITE_URL}/og/home.png`;

// Per-category raster 1200×630 PNG OpenGraph fallback images (generated from
// the Digital Garden Index SVG artwork at build time), so coverless detail
// pages also share crisp social cards instead of `.svg` placeholders that
// social crawlers ignore.
export const COVER_FALLBACK = {
  article: "/og/articles.png",
  recipe: "/og/cooking.png",
  music: "/og/music.png",
  photography: "/og/photography.png",
  book: "/og/books.png",
  movie: "/og/cinema.png",
  game: "/og/games.png",
  review: "/og/reviews.png",
} as const;

export type OgSectionKey =
  | "home"
  | "articles"
  | "photography"
  | "cooking"
  | "music"
  | "books"
  | "games"
  | "cinema"
  | "reviews"
  | "about"
  | "links"
  | "accessibility";

interface LocalizedOgCopy {
  title: string;
  description: string;
  alt: string;
}

interface SectionOgEntry {
  imagePath: string;
  copy: Record<Locale, LocalizedOgCopy>;
}

const SECTION_OG_ENTRIES: Record<OgSectionKey, SectionOgEntry> = {
  home: {
    imagePath: "/og/home.png",
    copy: {
      en: {
        title: "Zau Julio | Software Engineer",
        description:
          "Software Engineer specializing in full-stack development, machine learning, and creative side projects. Explore the Digital Garden Index — seven spaces, each with its own atmosphere.",
        alt: "Zaú Júlio — Software Engineer & Digital Garden Index featuring all seven spaces",
      },
      pt: {
        title: "Zau Julio | Engenheiro de Software",
        description:
          "Engenheiro de Software focado em desenvolvimento full-stack, machine learning e projetos criativos. Explore o Digital Garden Index — sete espaços, cada um com sua própria atmosfera.",
        alt: "Zaú Júlio — Engenheiro de Software e Digital Garden Index com os sete espaços",
      },
    },
  },
  articles: {
    imagePath: "/og/articles.png",
    copy: {
      en: {
        title: "Zau Julio | Articles",
        description:
          "Engineering essays, deep dives, architecture notes, and technical reflections.",
        alt: "Zaú Júlio — Articles, Digital Garden Index 01 / 07",
      },
      pt: {
        title: "Zau Julio | Artigos",
        description:
          "Ensaios de engenharia, aprofundamentos técnicos, notas de arquitetura e reflexões.",
        alt: "Zaú Júlio — Artigos, Digital Garden Index 01 / 07",
      },
    },
  },
  photography: {
    imagePath: "/og/photography.png",
    copy: {
      en: {
        title: "Zau Julio | Photography",
        description: "Visual diaries, street frames, light studies, and curated photo albums.",
        alt: "Zaú Júlio — Photography, Digital Garden Index 02 / 07",
      },
      pt: {
        title: "Zau Julio | Fotografia",
        description: "Diários visuais, fotografia de rua, estudos de luz e álbuns curados.",
        alt: "Zaú Júlio — Fotografia, Digital Garden Index 02 / 07",
      },
    },
  },
  cooking: {
    imagePath: "/og/cooking.png",
    copy: {
      en: {
        title: "Zau Julio | Cooking",
        description: "Tested kitchen recipes, comfort plates, breads, and seasonal experiments.",
        alt: "Zaú Júlio — Cooking, Digital Garden Index 03 / 07",
      },
      pt: {
        title: "Zau Julio | Culinária",
        description: "Receitas testadas na cozinha, pratos afetivos, pães e experimentos.",
        alt: "Zaú Júlio — Culinária, Digital Garden Index 03 / 07",
      },
    },
  },
  music: {
    imagePath: "/og/music.png",
    copy: {
      en: {
        title: "Zau Julio | Music",
        description:
          "Curated playlists, late-night listening sessions, and albums on heavy rotation.",
        alt: "Zaú Júlio — Music, Digital Garden Index 04 / 07",
      },
      pt: {
        title: "Zau Julio | Música",
        description: "Playlists curadas, sessões de escuta e álbuns em alta rotação.",
        alt: "Zaú Júlio — Música, Digital Garden Index 04 / 07",
      },
    },
  },
  books: {
    imagePath: "/og/books.png",
    copy: {
      en: {
        title: "Zau Julio | Books",
        description: "Reading log, favorite editions, margin annotations, and literary picks.",
        alt: "Zaú Júlio — Books, Digital Garden Index 05 / 07",
      },
      pt: {
        title: "Zau Julio | Livros",
        description: "Registro de leituras, edições favoritas, anotações e recomendações.",
        alt: "Zaú Júlio — Livros, Digital Garden Index 05 / 07",
      },
    },
  },
  games: {
    imagePath: "/og/games.png",
    copy: {
      en: {
        title: "Zau Julio | Games",
        description: "Played catalog across platforms, indie gems, classics, and design notes.",
        alt: "Zaú Júlio — Games, Digital Garden Index 06 / 07",
      },
      pt: {
        title: "Zau Julio | Jogos",
        description: "Catálogo jogado entre plataformas, indies, clássicos e notas de design.",
        alt: "Zaú Júlio — Jogos, Digital Garden Index 06 / 07",
      },
    },
  },
  cinema: {
    imagePath: "/og/cinema.png",
    copy: {
      en: {
        title: "Zau Julio | Cinema",
        description:
          "Films, series, visual storytelling, and personal ratings from the screening room.",
        alt: "Zaú Júlio — Cinema, Digital Garden Index 07 / 07",
      },
      pt: {
        title: "Zau Julio | Cinema",
        description: "Filmes, séries, narrativa visual e avaliações pessoais da sala de projeção.",
        alt: "Zaú Júlio — Cinema, Digital Garden Index 07 / 07",
      },
    },
  },
  reviews: {
    imagePath: "/og/reviews.png",
    copy: {
      en: {
        title: "Zau Julio | Reviews",
        description: "Long-form notes, ratings, and reflections across books, games, and cinema.",
        alt: "Zaú Júlio — Reviews archive for books, games, and cinema",
      },
      pt: {
        title: "Zau Julio | Resenhas",
        description: "Notas aprofundadas, avaliações e reflexões sobre livros, jogos e cinema.",
        alt: "Zaú Júlio — Arquivo de resenhas de livros, jogos e cinema",
      },
    },
  },
  about: {
    imagePath: "/og/about.png",
    copy: {
      en: {
        title: "Zau Julio | About this site",
        description:
          "Colophon, engineering architecture, and the story behind this digital garden.",
        alt: "Zaú Júlio — About this site & system blueprint",
      },
      pt: {
        title: "Zau Julio | Sobre este site",
        description:
          "Colofão, arquitetura de engenharia e a história por trás deste jardim digital.",
        alt: "Zaú Júlio — Sobre este site e arquitetura do sistema",
      },
    },
  },
  links: {
    imagePath: "/og/links.png",
    copy: {
      en: {
        title: "@ZauJulio — Links",
        description: "Software Developer — All my links in one place.",
        alt: "@ZauJulio — Directory of links and Digital Garden spaces",
      },
      pt: {
        title: "@ZauJulio — Links",
        description: "Engenheiro de Software — Todos os meus links em um só lugar.",
        alt: "@ZauJulio — Diretório de links e espaços do Digital Garden",
      },
    },
  },
  accessibility: {
    imagePath: "/og/accessibility.png",
    copy: {
      en: {
        title: "Zau Julio | Accessibility",
        description:
          "Keyboard navigation, high-contrast light and dark palettes, semantic markup, and reduced motion.",
        alt: "Zaú Júlio — Accessibility statement and contrast specification",
      },
      pt: {
        title: "Zau Julio | Acessibilidade",
        description:
          "Navegação por teclado, alto contraste nos temas claro e escuro, semântica e movimento reduzido.",
        alt: "Zaú Júlio — Declaração de acessibilidade e especificação de contraste",
      },
    },
  },
};

// Detail routes that own a dedicated `+Head.tsx` emitting item-specific `og:image`
// (articles, recipes, playlists, plus albums, books, games, and reviews).
const DEDICATED_DETAIL_HEAD_RE =
  /^\/(articles|cooking|music|photography|books|games|reviews)\/[^/]+$/;

export interface ResolvedSectionOgMeta {
  section: OgSectionKey;
  image: string;
  title: string;
  description: string;
  alt: string;
  hasDedicatedDetailHead: boolean;
}

/**
 * Resolves the OpenGraph hero card, localized title/description, and whether a
 * route has a dedicated item-level `+Head.tsx` (so root `+Head.tsx` never
 * emits duplicate `og:image` / `twitter:image` tags on detail routes).
 */
export function resolveSectionOgMeta(logicalPath: string, locale: Locale): ResolvedSectionOgMeta {
  const normalized =
    logicalPath.length > 1 && logicalPath.endsWith("/") ? logicalPath.slice(0, -1) : logicalPath;

  const firstSegment = normalized === "/" ? "" : normalized.slice(1).split("/")[0];
  const section: OgSectionKey =
    firstSegment && firstSegment in SECTION_OG_ENTRIES ? (firstSegment as OgSectionKey) : "home";

  const entry = SECTION_OG_ENTRIES[section];
  const copy = entry.copy[locale] ?? entry.copy.en;

  return {
    section,
    image: `${SITE_URL}${entry.imagePath}`,
    title: copy.title,
    description: copy.description,
    alt: copy.alt,
    hasDedicatedDetailHead: DEDICATED_DETAIL_HEAD_RE.test(normalized),
  };
}

/**
 * Absolutize a cover/asset reference for use as an `og:image` — crawlers
 * (Facebook, WhatsApp, X) require an absolute URL. Root-relative paths
 * (`/covers/foo.jpg`) get the production origin prepended; already-absolute
 * `http(s)` URLs (e.g. YouTube thumbnails) pass through untouched.
 *
 * When the cover is missing, returns `fallback` (itself absolutized) — pass a
 * `COVER_FALLBACK.*` section hero PNG for a share card that reflects the content
 * type, or omit it to get the home hero card. Never returns empty, so a share
 * card is never blank.
 */
export function absoluteAsset(
  cover: string | undefined,
  fallback: string = OG_FALLBACK_IMAGE,
): string {
  const value = cover || fallback;
  if (/^https?:\/\//i.test(value)) return value;
  return `${SITE_URL}${value.startsWith("/") ? "" : "/"}${value}`;
}

/**
 * Convert a human duration (`"1h 20min"`, `"40 min"`, `"2 h"`) to an ISO-8601
 * duration (`"PT1H20M"`) for schema.org Recipe `prepTime`/`cookTime`. Returns
 * `undefined` when nothing parses, so callers can omit the field entirely.
 */
export function toISODuration(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const hours = /(\d+)\s*h/i.exec(value)?.[1];
  const minutes = /(\d+)\s*m(?:in)?/i.exec(value)?.[1];
  if (!hours && !minutes) return undefined;
  return `PT${hours ? `${hours}H` : ""}${minutes ? `${minutes}M` : ""}`;
}
