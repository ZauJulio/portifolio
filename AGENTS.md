# AGENTS.md

Canonical guidance for AI agents working in this repository — mandatory quality checks, architecture notes, content engines, i18n gotchas, and build scripts.

## STRICT MANDATORY PROCEDURE FOR CODE EDITS

Whenever you edit, modify, refactor, or add **CODE** to this repository, you **MUST** run the following commands **in order**:

```bash
bun run check
bun run typecheck
bun run test
bun run build
```

1. **`bun run check`** — `oxlint` + `oxfmt`. ⚠️ This project uses **OXC**, NOT Biome, ESLint, or Prettier.
2. **`bun run typecheck`** — `tsc --noEmit`.
3. **`bun run test`** — Vitest unit/component suites.
4. **`bun run build`** — runs thumbnail generation, Vike SSG/SSR build + Indago codegen, and sitemap `<lastmod>` update from real file dates.

If **any** command fails or produces **ANY** warnings or errors, fix them before considering the task complete. **Do not ask for permission to fix errors — just fix them, then rerun the checks.**

---

## Repository Shape

Flat single-package Bun repo (no workspaces, no turbo). The app lives at the root: **Vike** hybrid SSG + SSR (**React 19**, **Hono**, **Three.js / R3F**, **Tailwind CSS v4**, bilingual `/` `en`, `/pt` `pt-BR`).

The content engines are consumed **from npm** — [`@indago/hyper-down`](https://www.npmjs.com/package/@indago/hyper-down) (Markdown/MDX → SQLite FTS5, SSR-only) and [`@indago/hyper-json`](https://www.npmjs.com/package/@indago/hyper-json) (JSON Schema → typed content). Their source lives in [ZauJulio/indago](https://github.com/ZauJulio/indago); each installed package ships a `.agents/` reference tree.

### Directory Conventions

- `src/pages/` — Vike filesystem routes (`+Page`, `+data`, `+config`, `@slug/`). Includes `/`, `/articles`, `/cooking`, `/photography`, `/music`, `/books`, `/games`, `/cinema`, `/reviews`, `/about`, `/links`.
- `src/views/` — Page-level view components (`HomePage`, `ArticlesPage`, `CookingPage`, `PhotographyPage`, `MusicPage`, `BooksPage`, `GamesPage`, `CinemaPage`, `ReviewsPage`, `AboutPage`, `LinksPage`).
- `src/components/` — Organized by domain/type:
  - `3d/` — Three.js / React Three Fiber interactive scenes (co-located with their helper modules, e.g. `BookExhibitionStage/`, `ConsoleScene/`, `VinylTurntable/`).
  - `design/` — Editorial layout chrome and domain display widgets (`Header`, `Footer`, `SmartImage`, `BookShelfDisplay/`, `KitchenTicketCard/`, `PhotoInfiniteBoard/`, etc.).
  - `icons/` — Brand and platform SVG icon components (`Logo.tsx`, `PlatformBrandLogos.tsx`, `SocialIcons.tsx`).
  - `ilustrations/` — Handcrafted SVG illustrations (`GardenIllustrations.tsx`).
  - `mdx/` — MDX rendering components (`mdx-components.tsx`, `InlineMarkdown.tsx`, `Mermaid.tsx`, `ScaffoldBox.tsx`, `UpdateLog.tsx`).
  - `navigation/` — Routing & reading navigation (`Link.tsx`, `Breadcrumbs.tsx`, `PageHeader.tsx`, `PageMinimap.tsx`, `Pagination.tsx`).
  - `content/` — Shared media/review subject shells (`MediaCard.tsx`, `SubjectHeader.tsx`, `ReviewSection.tsx`, etc.).
  - `ui/` — Reusable primitives (`Toast.tsx`, `CopyLinkButton.tsx`, `Loading.tsx`, `Analytics.tsx`).
- `src/i18n/` — Unified i18next configuration (`index.ts`, `i18next.d.ts`, `locales/{en,pt}.json`).
- `scripts/` — Build automation:
  - `scripts/generate-thumbnails.ts` — Declarative source → target WebP thumbnail generator (`public/{photos,covers,recipes}` → `public/thumbs/...`). Skips existing thumbnails unless `FORCE_REGENERATE_THUMBS=1` (or `true`).
  - `scripts/update-sitemap-lastmod.ts` — Rewrites `public/sitemap.xml` `<lastmod>` dates from real source file edit timestamps (frontmatter `lastmod`/`updated` or OS `mtime`), never build time.
  - `scripts/build.ts` — Orchestrates thumbnails → `vite build` → sitemap `<lastmod>` update.

---

## Architecture Notes

### Content Flow (Engines)

- **SSR-only**: HyperDown SQLite is queried exclusively on the server, in Vike `+data` loaders, through the generated lazy `<type>Repository` (`.hyper-down/content/<type>/builder.ts`). There is no client-side database.
- SQLite stores **only frontmatter metadata**; the MD/MDX body is tokenized into the contentless FTS5 index (`detail="column"` + build-time `'optimize'`) but never stored. Bodies load via the codegen-generated eager `import.meta.glob` map (`@hyper-down/default` → `contentModules`), resolved with `createContentResolver` and rendered with `MdxRender`.
- **`hyperdownMdxPlugin` MUST be listed before `vike()`/`react()`** in `vite.config.ts`. It compiles every `.mdx` article, recipe, and review with `remarkMath`, `remarkFrontmatter`, `remarkGfm`, `remarkHeadingBadges`, `rehypeSlug`, `rehypeKatex`, and `rehypeHighlight`.
- Loaders read the `.db` with `bun:sqlite` — or `node:sqlite` (Node ≥22, e.g. Vercel). Production prefers `dist/metadata/<name>.db`.
- Listing pages are URL-driven (`q`/`tag`/`cuisine`/`page`/`sort`/`dir` from `pageContext.urlParsed.search`); detail pages use `getMetaBySlug` + the resolver.
- Content `.db` files are build artifacts — regenerated every build, never committed.
- Content types are defined in `frontmatter.json` (root, FrontMatter CMS format); `hyperdown.config.json` points at it and at `./content`.
- **Articles are `index: "composed"`** (`hyperdown.config.json#database.indexByCollection.article`): the writer also builds an `article_sections` table + per-section FTS and stores the heading tree on each row's `sections` column. `getMetaBySlug` returns `meta.sections` (`SectionNode[]`); `searchSections()` powers section-level search. `remarkHeadingBadges` strips `#[label/#color]` heading badges from the body before `rehype-slug` generates anchors — they resurface as sidebar pills.

### Content Authoring

- **Articles / recipes / reviews**: `.mdx` under `content/<type>/<lang>/` (slug = filename); the build regenerates the SQLite indexes (never committed).
- **Structured data**: `.json` under `content/<type>/` (`books`, `channels`, `education`, `games`, `languages`, `movies`, `music`, `photography`, `profile`, `projects`, `skills`), validated against the sibling `schema.json`.
- **Thumbnails**: Run `bun run thumbs` (or `bun run build`) after adding new images under `public/photos/`, `public/covers/`, or `public/recipes/`. Set `FORCE_REGENERATE_THUMBS=1` to force regeneration of all thumbnails.

### Tutorials, Search & Reading State

- **Tutorial articles** (frontmatter `tags` includes `"tutorial"`) render `TutorialSidebar` (`src/components/content/TutorialSidebar.tsx`) — wraps `<Sidebar/>` (`@indago/hyper-down` + `sidebar.css`) fed `article.sections`, with scroll-spy active highlight (`use-active-section.ts`), viewport-height compression, a desktop left panel, and a mobile drawer.
- **`ArticleSearch`** (`src/components/content/ArticleSearch.tsx`) shows on article detail pages. Plain text → all-articles search; a leading `#` → current-page sections only. Detail pages are prerendered, so it fetches the **Hono `/api/search`** JSON route (`src/server/hono.ts`, registered before `vike(app)`) → `{ pages, sections }` via `articleRepository.search` + `searchSections`.
- **Reading state** (`src/hooks/use-reading-state.ts`): opened articles/recipes are recorded in `localStorage` (`portifolio:reading`); detail pages call `markRead` on mount. SSR starts empty and hydrates post-mount (no hydration mismatch).

### The Vike App & i18n Gotchas

- **Vike** (`vike` + `vike-react` + `vike-server` + `@vikejs/hono`), **hybrid SSG + SSR**: global `prerender: { partial: true }`; listings (`articles/`, `cooking/`) set `prerender: false` so `+data` search is live SSR (this also keeps `dist/server/index.mjs` in the build); detail pages (`@slug`) set `prerender: true`. `+config.ts` sets `passToClient: ["locale", "canonical", "displayLocale", "urlPathnameLocalized"]`.
- **i18n is locale-stripping** (`src/i18n/index.ts` + `src/pages/+onBeforeRoute.ts`): default locale `en` is prefix-free; `pt-BR` lives under `/pt`. `+onBeforeRoute` strips the prefix and sets `pageContext.locale` + `urlLogical`.
  - ⚠️ **`urlLogical` MUST include the query string and hash** — Vike re-parses `urlParsed` from it; a pathname-only value silently empties every URL-driven loader. Build it as `urlPathnameWithoutLocale + searchOriginal + hashOriginal`.
- **`useSearchParamsNav`**: must build the target from **`window.location.pathname`** (locale-prefixed), not `pageContext.urlPathname` (locale-stripped) — otherwise `/pt` visitors get bounced to the default locale. Passes `keepScrollPosition: true`.
- **`useSearchDebounce`**: the guard `searchInput === serverQuery` makes it Strict-Mode-safe — never replace it with an `isFirstRender` ref.
- **`PageMinimap`**: `cloneArticleInto` **must strip every descendant `id`** from the clone, or hash navigation targets the mirror copy.
- **Article hash scroll**: Vike intercepts `<a href="#…">` via `pushState`, so a **capture-phase** click listener handles TOC clicks.
- E2E (Playwright, `e2e/`) covers these behaviors as regression specs.

### Deploy (Vercel & Docker)

- `vite-plugin-vercel` is enabled only when `VERCEL=1` (Vercel sets it); it rewrites the build into `.vercel/output/` (Build Output API). Locally/Docker, a plain build yields a runnable SSR server (`bun run start`).
- The production domain is **`zaujulio.com`** (custom domain on Vercel; legacy `zaujulio.com.br` 308-redirects to it). Site URLs come from `VITE_SITE_URL` (canonical/OG/hreflang in `+Head.tsx`) and `hyperdown.config.json` / `hyperjson.config.json` `siteUrl` (sitemap) — keep all on `https://zaujulio.com`. ⚠️ Never reintroduce `.com.br` into canonicals or sitemaps.

### Auto-generated — Do Not Edit Manually

- `.hyper-down/**` (`content/*/{types,builder,modules}.ts`, `default.ts`)
- `.hyper-json/src/content/**` (`generated.d.ts`, per-type `types.ts`)
- `public/thumbs/**` (generated by `scripts/generate-thumbnails.ts`)

Regenerated by the build scripts and Vite plugins (idempotent writes).
