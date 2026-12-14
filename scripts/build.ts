import { cpSync, existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";

import { generateAllOgImages } from "./generate-og-images";
import { generateAllThumbnails } from "./generate-thumbnails";
import { updateSitemapLastmod } from "./update-sitemap-lastmod";

// Ensure Vite/React always compiles server & client chunks with production
// `react/jsx-runtime` rather than `react/jsx-dev-runtime` (`jsxDEV` is undefined
// when running `NODE_ENV=production bun dist/server/index.mjs`).
process.env.NODE_ENV = "production";
const { build } = await import("vike/api");

// Generate WebP thumbnails for photography, covers, and recipes before Vite copies `public/`.
// Existing thumbnails are skipped unless FORCE_REGENERATE_THUMBS=1 is set.
const thumbSummary = await generateAllThumbnails();
process.stdout.write(
  `[thumbs] generated=${thumbSummary.generated} skipped=${thumbSummary.skipped} failed=${thumbSummary.failed}\n`,
);

// Generate 1200x630 OpenGraph hero images from the Digital Garden SVG artwork before Vite copies `public/`.
const ogSummary = await generateAllOgImages();
process.stdout.write(
  `[og] generated=${ogSummary.generated} skipped=${ogSummary.skipped} failed=${ogSummary.failed}\n`,
);

// `vike build` (CLI) force-exits right after prerendering (forceExit is true for
// any CLI run), killing the process before vite-plugin-vercel's `buildApp` hook
// emits `.vercel/output/` — so Vercel deploys failed with an empty Build Output.
// The `vike/api` path skips that force-exit; the explicit exit(0) replaces it,
// since prerendering leaves live handles (pino worker, SQLite) that would
// otherwise hang the process.
await build();

// Reconcile the served sitemap with the freshly generated one and stamp each URL's
// `<lastmod>` strictly from the real OS modification time (or frontmatter metadata)
// of its source file(s), rather than the build timestamp.
const freshSitemap = "public/sitemap.xml";
if (existsSync(freshSitemap)) {
  updateSitemapLastmod(freshSitemap);
  for (const dest of ["dist/client/sitemap.xml", ".vercel/output/static/sitemap.xml"]) {
    if (existsSync(dirname(dest))) cpSync(freshSitemap, dest);
  }
}

// Ship the HyperDown SQLite metadata DBs inside each serverless function: the
// lambda filesystem is the `.func` directory (cwd = /var/task), and the engine's
// SSR client probes `<cwd>/metadata/<name>.db` in production. vite-plugin-vercel
// only traces statically-imported assets, so the `.db` files (resolved via fs at
// runtime) must be copied in explicitly.
const output = ".vercel/output";
const metadataDir = join(output, "metadata");
const functionsDir = join(output, "functions");
if (existsSync(metadataDir) && existsSync(functionsDir)) {
  for (const fn of readdirSync(functionsDir).filter((dir) => dir.endsWith(".func"))) {
    cpSync(metadataDir, join(functionsDir, fn, "metadata"), { recursive: true });
  }
}

process.exit(0);
