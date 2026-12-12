import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const FRONTMATTER_DATE_RE = /^(?:lastmod|updated|updatedAt)\s*:\s*["']?(\d{4}-\d{2}-\d{2})/im;

function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Resolves the real modification date of a source file (or latest file inside a directory)
 * from explicit frontmatter metadata (`lastmod`/`updated`) when available, falling back to OS mtime.
 */
export function getRealFileLastmod(filePath: string): Date | null {
  if (!existsSync(filePath)) return null;

  let stats;
  try {
    stats = statSync(filePath);
  } catch {
    return null;
  }

  if (stats.isDirectory()) {
    let latest: Date | null = null;
    for (const entry of readdirSync(filePath, { withFileTypes: true })) {
      const childDate = getRealFileLastmod(join(filePath, entry.name));
      if (childDate && (!latest || childDate.getTime() > latest.getTime())) {
        latest = childDate;
      }
    }
    return latest ?? stats.mtime;
  }

  if (filePath.endsWith(".mdx") || filePath.endsWith(".md")) {
    try {
      const head = readFileSync(filePath, "utf8").slice(0, 1200);
      const fmMatch = head.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      if (fmMatch) {
        const dateMatch = fmMatch[1].match(FRONTMATTER_DATE_RE);
        if (dateMatch) {
          const parsed = new Date(`${dateMatch[1]}T00:00:00.000Z`);
          if (!Number.isNaN(parsed.getTime())) return parsed;
        }
      }
    } catch {
      // Fall back to OS mtime
    }
  }

  return stats.mtime;
}

/**
 * Maps a public sitemap route pathname to the backing content/page files whose
 * real modification timestamps determine `<lastmod>`.
 */
export function resolveSourceFilesForRoute(pathname: string): string[] {
  const isPt = pathname === "/pt" || pathname.startsWith("/pt/");
  const langDir = isPt ? "pt-BR" : "en";
  const logical = isPt ? pathname.slice(3) || "/" : pathname || "/";
  const segments = logical.split("/").filter(Boolean);

  if (segments.length === 0) {
    return [
      `content/profile/${langDir}/profile.json`,
      `content/education/${langDir}/education.json`,
      "content/projects/en/projects.json",
      "src/views/HomePage.tsx",
    ];
  }

  const [section, slug] = segments;

  if (section === "articles") {
    if (slug) return [`content/article/${langDir}/${slug}.mdx`];
    return ["src/views/ArticlesPage.tsx", `content/article/${langDir}`];
  }

  if (section === "cooking") {
    if (slug) return [`content/recipe/${langDir}/${slug}.mdx`];
    return ["src/views/CookingPage.tsx", `content/recipe/${langDir}`];
  }

  if (section === "reviews") {
    if (slug) return [`content/review/${langDir}/${slug}.mdx`];
    return ["src/views/ReviewsPage.tsx", `content/review/${langDir}`];
  }

  if (section === "books") {
    return [`content/books/${langDir}/books.json`, "src/views/BooksPage.tsx"];
  }

  if (section === "games") {
    return [`content/games/${langDir}/games.json`, "src/views/GamesPage.tsx"];
  }

  if (section === "cinema" || section === "movies") {
    return [`content/movies/${langDir}/movies.json`, "src/views/CinemaPage.tsx"];
  }

  if (section === "music") {
    return [
      `content/music/${langDir}/playlists.json`,
      "content/music/en/favorites.json",
      `content/channels/${langDir}/channels.json`,
      "src/views/MusicPage.tsx",
    ];
  }

  if (section === "photography") {
    return [`content/photography/${langDir}/photography.json`, "src/views/PhotographyPage.tsx"];
  }

  if (section === "links") {
    return [`content/profile/${langDir}/profile.json`, "src/views/LinksPage.tsx"];
  }

  if (section === "about") {
    return ["src/views/AboutPage.tsx", `src/i18n/locales/${isPt ? "pt" : "en"}.json`];
  }

  return [];
}

export function resolveRouteLastmodDate(pathname: string): string | null {
  const candidates = resolveSourceFilesForRoute(pathname);
  let latest: Date | null = null;

  for (const candidate of candidates) {
    const dt = getRealFileLastmod(candidate);
    if (dt && (!latest || dt.getTime() > latest.getTime())) {
      latest = dt;
    }
  }

  return latest ? formatIsoDate(latest) : null;
}

/**
 * Rewrites `<lastmod>` entries inside `sitemap.xml` using the real OS mtime or
 * frontmatter metadata of each route's backing files instead of build time.
 */
export function updateSitemapLastmod(sitemapPath = "public/sitemap.xml"): number {
  if (!existsSync(sitemapPath)) return 0;
  const xml = readFileSync(sitemapPath, "utf8");
  let updatedCount = 0;

  const updatedXml = xml.replace(/<url>([\s\S]*?)<\/url>/g, (block) => {
    const locMatch = block.match(/<loc>([^<]+)<\/loc>/);
    if (!locMatch) return block;

    let pathname = "/";
    try {
      pathname = new URL(locMatch[1].trim()).pathname;
    } catch {
      return block;
    }

    const realDate = resolveRouteLastmodDate(pathname);
    if (!realDate) return block;

    updatedCount += 1;
    if (/<lastmod>[^<]*<\/lastmod>/.test(block)) {
      return block.replace(/<lastmod>[^<]*<\/lastmod>/, `<lastmod>${realDate}</lastmod>`);
    }
    return block.replace(/<\/loc>/, `</loc>\n    <lastmod>${realDate}</lastmod>`);
  });

  writeFileSync(sitemapPath, updatedXml, "utf8");
  return updatedCount;
}

if (import.meta.main) {
  const updated = updateSitemapLastmod("public/sitemap.xml");
  process.stdout.write(`[sitemap] updated ${updated} <lastmod> entries from real file mtimes\n`);
}
