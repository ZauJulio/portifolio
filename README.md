# Zaú Júlio — Portfolio

<p align="center">
  <a href="https://zaujulio.com"><img alt="Live" src="https://img.shields.io/badge/live-zaujulio.com-black?logo=vercel" /></a>
  <a href="https://github.com/ZauJulio/indago"><img alt="Powered by Indago" src="https://img.shields.io/badge/powered%20by-Indago-801336" /></a>
  <a href="./LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-green" /></a>
</p>

<p align="center">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white" />
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" />
  <img alt="Vike" src="https://img.shields.io/badge/Vike-0.4-CA4DF6?logo=react&logoColor=white" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" />
  <img alt="Hono" src="https://img.shields.io/badge/Hono-4-E36002?logo=hono&logoColor=white" />
  <img alt="Tailwind" src="https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white" />
  <img alt="Bun" src="https://img.shields.io/badge/Bun-1-000000?logo=bun&logoColor=white" />
</p>

Personal portfolio and digital garden — a [Vike](https://vike.dev/) **hybrid SSG + SSR** site (React 19, Hono, Three.js, bilingual: `/` en · `/pt` pt-BR) and the reference consumer of the [**Indago**](https://github.com/ZauJulio/indago) content engines.

> **Origins.** This repository supersedes my previous portfolio at
> [`ZauJulio/zaujulio.github.io`](https://github.com/ZauJulio/zaujulio.github.io) (a GitHub
> Pages site). The codebase was rebuilt here from the ground up; the migration is marked by
> the annotated `migrated-from-zaujulio.github.io` git tag on the initial commit.

## Summary

- [Stack](#stack)
- [Quick start](#quick-start)
- [Project structure](#project-structure)
- [How content is loaded](#how-content-is-loaded)
- [Thumbnails & Sitemap pipeline](#thumbnails--sitemap-pipeline)
- [Authoring content](#authoring-content)
- [i18n](#i18n)
- [Testing](#testing)
- [Deploy](#deploy)

## Stack

- **Vike** (`vike` + `vike-react` + `vike-server` + `@vikejs/hono`) — hybrid rendering:
  global `prerender: { partial: true }`; the `articles`/`cooking` **listings opt out**
  (`prerender: false`) so full-text search runs live on the server; **detail pages are
  prerendered** to static HTML.
- [`@indago/hyper-down`](https://www.npmjs.com/package/@indago/hyper-down) — Markdown/MDX →
  SQLite (contentless FTS5), queried server-side in `+data` loaders. Powers the searchable
  `articles`, `cooking`, and `reviews` sections.
- [`@indago/hyper-json`](https://www.npmjs.com/package/@indago/hyper-json) — JSON Schema →
  validated, typed JSON imports. Powers `profile`, `projects`, `skills`, `education`,
  `languages`, `books`, `games`, `movies` (`/cinema`), `music`, `channels`, and `photography`.
- **React 19** · **Tailwind CSS v4** · **Three.js / React Three Fiber** (3D interactive book showcase, console lounge, and turntable) · **i18next** · MDX pipeline with
  `remark-gfm`/`remark-math`/`remarkHeadingBadges` + `rehype-slug`/`rehype-katex`/`rehype-highlight`.

## Quick start

> Requires **Bun** (package manager pinned to `bun@1.3.5`).

```bash
bun install

bun run dev        # Vike dev server (port 3000)
bun run thumbs     # generate WebP thumbnails (skips existing; FORCE_REGENERATE_THUMBS=1 to overwrite)
bun run build      # thumbnails + Indago codegen + SSG prerender + server bundle + real-mtime sitemap
bun run preview    # preview the production build
bun run start      # serve the production build (bun dist/server/index.mjs)
bun run typecheck  # tsc --noEmit
bun run test       # vitest (component/unit)
bun run test:e2e   # Playwright end-to-end specs (e2e/)
bun run check      # oxlint + oxfmt (OXC — not ESLint/Prettier/Biome)
```

## Project structure

```text
portifolio/
├── src/
│   ├── pages/                  Vike pages (+Page / +data / +config), filesystem-routed
│   │   ├── +onBeforeRoute.ts   i18n locale-stripping (/pt → urlLogical → pageContext.locale)
│   │   ├── +Layout.tsx         shared editorial shell; applies the URL-derived locale to i18next
│   │   ├── articles/           HyperDown listing (live SSR search) + @slug/ detail (SSG)
│   │   ├── cooking/            HyperDown recipes pass + @slug/ detail
│   │   ├── photography/        infinite photo board + @slug/ album pages
│   │   ├── music/              record store, 3D turntable, playlists & channels
│   │   ├── books/              3D book showcase & interactive bookshelf
│   │   ├── games/              console lounge, YouTube trailer mini-player & shelf
│   │   ├── cinema/             curated films, series & anime catalog + @slug/ detail
│   │   ├── reviews/            cultural essays & linked subject reviews
│   │   └── index/ · about/ · links/   landing, colophon & link-in-bio pages
│   ├── views/                  page-level view components
│   ├── components/
│   │   ├── 3d/                 Three.js / R3F stages (co-located with helper utils)
│   │   ├── content/            media/review cards, search, tutorial sidebar
│   │   ├── design/             Header, Footer, SmartImage, bookshelf, kitchen tickets, board
│   │   ├── icons/              brand, social & console SVG logos
│   │   ├── ilustrations/       custom editorial SVG illustrations
│   │   ├── mdx/                MDX components, Mermaid diagrams, InlineMarkdown, UpdateLog
│   │   ├── navigation/         Link, Breadcrumbs, PageHeader, PageMinimap, Pagination
│   │   └── ui/                 Toast, CopyLinkButton, Loading, Analytics
│   ├── hooks/                  useSearchParamsNav, useSearchDebounce, reading state
│   ├── i18n/                   unified i18next setup, types & locale JSONs (en, pt)
│   ├── lib/ · utils/           shared helpers (thumbnails, YouTube, recipe parser, etc.)
│   └── server/                 Hono SSR entry & /api/search route
├── scripts/
│   ├── build.ts                full build orchestrator
│   ├── generate-thumbnails.ts  declarative WebP thumbnail pipeline (sharp)
│   └── update-sitemap-lastmod.ts  real-file-mtime sitemap <lastmod> updater
├── content/
│   ├── article/<lang>/*.mdx    prose       → HyperDown (SQLite FTS5, composed sections)
│   ├── recipe/<lang>/*.mdx     recipes     → HyperDown
│   ├── review/<lang>/*.mdx     reviews     → HyperDown
│   └── <type>/*.json           profile · projects · skills · education · languages · books ·
│                               games · movies · music · channels · photography → HyperJson
├── .hyper-down/                HyperDown codegen output (builders, MDX maps) — generated
├── .hyper-json/                HyperJson codegen output (ambient types) — generated
├── frontmatter.json            content-type definitions (FrontMatter CMS format)
├── hyperdown.config.json       HyperDown engine config
├── hyperjson.config.json       HyperJson engine config
├── __tests__/                  Vitest unit/component tests
└── e2e/                        Playwright specs
```

### Content engines

Both engines are developed in the [**Indago**](https://github.com/ZauJulio/indago) monorepo
and installed from npm — this portfolio is their reference consumer:

- **[`@indago/hyper-down`](https://github.com/ZauJulio/indago/tree/main/packages/HyperDown)**
  ([npm](https://www.npmjs.com/package/@indago/hyper-down)) — Markdown/MDX → a contentless
  **SQLite FTS5** index, queried **server-side** in Vike `+data` loaders. Powers the
  full-text-searchable **articles**, **cooking**, and **reviews** sections. The FTS index is
  kept compact with `detail="column"` plus a build-time `'optimize'` pass that merges index
  segments (~40% smaller `.db` than the FTS5 default).
- **[`@indago/hyper-json`](https://github.com/ZauJulio/indago/tree/main/packages/HyperJson)**
  ([npm](https://www.npmjs.com/package/@indago/hyper-json)) — JSON Schema → strict build-time
  validation + generated **TypeScript types** for fully-typed `.json` imports. Powers all
  structured collections across the site.

## How content is loaded

- **Listings** (`/articles`, `/cooking`): the `+data` loader reads the URL query
  (`q`/`tag`/`cuisine`/`page`/`sort`/`dir`), runs the HyperDown repository server-side
  (SQLite FTS5 `MATCH`), and returns serializable results; the page patches the query via
  `useSearchParamsNav` to revalidate. Served live (SSR).
- **Details** (`/articles/:slug`, `/cooking/:slug`, `/reviews/:slug`): metadata via
  `getMetaBySlug`; the MDX body is resolved with `createContentResolver` and rendered with
  `MdxRender`. Prerendered (SSG) with the body inlined in the HTML.
- **JSON pages** (`/books`, `/games`, `/cinema`, `/music`, `/photography`) import typed
  content directly — validated against each folder's `schema.json` at build time.

## Thumbnails & Sitemap pipeline

- **WebP Thumbnails** (`scripts/generate-thumbnails.ts`): configured via a declarative
  `THUMBNAIL_TARGETS` map (`public/photos`, `public/covers`, `public/recipes` →
  `public/thumbs/...`). Runs automatically on every `bun run build` and skips already
  generated files. Pass `FORCE_REGENERATE_THUMBS=1` to force regeneration of all assets.
  Original full-resolution `.jpg` images remain untouched (used by the Photography lightbox).
- **Real-date Sitemap** (`scripts/update-sitemap-lastmod.ts`): runs after Vite generates
  `public/sitemap.xml` and rewrites every `<lastmod>` tag using the real edit timestamp of
  its backing source files (explicit frontmatter `lastmod`/`updated` metadata or OS `mtime`),
  avoiding artificial build-time churn.

## Authoring content

- **Articles / recipes / reviews** — add an `.mdx` file under `content/<type>/<lang>/`
  (the filename is the slug) with the frontmatter fields defined in `frontmatter.json`.
  The build regenerates the SQLite indexes — `.db` files are build artifacts, never committed.
- **Structured data** — edit the `.json` under `content/<type>/<lang>/`; HyperJson
  validates it against the sibling `schema.json` and regenerates the ambient types.
- [Front Matter CMS](https://frontmatter.codes/) users get templates under
  `.frontmatter/templates/`.

## i18n

The default locale (`en`) is served prefix-free; `pt-BR` lives under `/pt`.
`+onBeforeRoute` strips the prefix into `urlLogical` (**including query string and hash**
— Vike re-parses `urlParsed` from it) and exposes `pageContext.locale`.
`useSearchParamsNav` navigates from the real `window.location.pathname`, so the `/pt`
prefix survives search/filter/sort navigation.

## Testing

- **Unit/component** (`__tests__/`, Vitest + happy-dom + Testing Library): routing,
  i18n-aware components, hooks, thumbnails, recipe parser, book textures, YouTube helpers,
  and sitemap mtime resolution.
- **E2E** (`e2e/`, Playwright): i18n navigation, live search, hash scroll, minimap —
  regression specs for every routing/i18n gotcha documented in [AGENTS.md](./AGENTS.md).

## Deploy

- **Vercel** — `vite-plugin-vercel` (enabled when `VERCEL=1`) rewrites the build into
  `.vercel/output/` (Build Output API); SSR runs on `node:sqlite`, reading the content
  databases from `dist/metadata/`.
- **Docker / any Bun host** — `docker compose up --build`, or `bun run build && bun run start`
  (Hono SSR server on `:3000`).

## License

[MIT](./LICENSE) © Zaú Júlio
