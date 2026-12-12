import { existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { dirname, extname, join, relative } from "node:path";

import sharp from "sharp";

export interface ThumbnailTarget {
  id: string;
  sourceDir: string;
  targetDir: string;
  maxWidth: number;
  quality: number;
}

/**
 * Declarative source -> target map for build-time WebP thumbnail generation.
 * Used across photography, articles, kitchen (recipes), games, books, cinema, and music channels.
 */
export const THUMBNAIL_TARGETS: readonly ThumbnailTarget[] = [
  {
    id: "photography",
    sourceDir: "public/photos",
    targetDir: "public/thumbs/photos",
    maxWidth: 960,
    quality: 82,
  },
  {
    id: "covers",
    sourceDir: "public/covers",
    targetDir: "public/thumbs/covers",
    maxWidth: 640,
    quality: 84,
  },
  {
    id: "recipes",
    sourceDir: "public/recipes",
    targetDir: "public/thumbs/recipes",
    maxWidth: 640,
    quality: 84,
  },
] as const;

const SUPPORTED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);

function walkRasterImages(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    const stats = statSync(fullPath);
    if (stats.isDirectory()) {
      walkRasterImages(fullPath, out);
    } else if (SUPPORTED_EXTENSIONS.has(extname(entry).toLowerCase())) {
      out.push(fullPath);
    }
  }
  return out;
}

export function resolveThumbnailOutputPath(sourceFile: string, target: ThumbnailTarget): string {
  const relPath = relative(target.sourceDir, sourceFile);
  const ext = extname(relPath);
  const baseWithoutExt = ext ? relPath.slice(0, -ext.length) : relPath;
  return join(target.targetDir, `${baseWithoutExt}.webp`);
}

export interface ThumbnailRunSummary {
  generated: number;
  skipped: number;
  failed: number;
}

export async function generateAllThumbnails(options?: {
  force?: boolean;
  targets?: readonly ThumbnailTarget[];
}): Promise<ThumbnailRunSummary> {
  const forceEnv =
    process.env.FORCE_REGENERATE_THUMBS === "1" ||
    process.env.FORCE_REGENERATE_THUMBS === "true" ||
    process.env.FORCE_THUMBS === "1" ||
    process.env.FORCE_THUMBS === "true";
  const force = options?.force ?? forceEnv;
  const targets = options?.targets ?? THUMBNAIL_TARGETS;

  const summary: ThumbnailRunSummary = { generated: 0, skipped: 0, failed: 0 };

  for (const target of targets) {
    const files = walkRasterImages(target.sourceDir);
    for (const sourceFile of files) {
      const destFile = resolveThumbnailOutputPath(sourceFile, target);

      if (!force && existsSync(destFile)) {
        summary.skipped += 1;
        continue;
      }

      mkdirSync(dirname(destFile), { recursive: true });
      try {
        await sharp(sourceFile)
          .rotate()
          .resize({ width: target.maxWidth, withoutEnlargement: true })
          .webp({ quality: target.quality, effort: 5 })
          .toFile(destFile);
        summary.generated += 1;
      } catch {
        summary.failed += 1;
      }
    }
  }

  return summary;
}

if (import.meta.main) {
  const force = process.argv.includes("--force");
  const summary = await generateAllThumbnails({ force });
  process.stdout.write(
    `[thumbs] generated=${summary.generated} skipped=${summary.skipped} failed=${summary.failed}\n`,
  );
  if (summary.failed > 0) process.exit(1);
}
