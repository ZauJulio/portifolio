// Default <head> tags rendered into every page's HTML (https://vike.dev/Head).
// `title` + `description` come from +config; this adds the SEO/OG/Twitter tags,
// the favicon, the JSON-LD structured data, and the per-page SEO URLs:
// canonical, og:url and the hreflang alternates (en / pt-BR / x-default).

import { usePageContext } from "vike-react/usePageContext";

import { I18N, stripLocale, type Locale } from "@/i18n";
import {
  absoluteUrl,
  OG_IMAGE_HEIGHT,
  OG_IMAGE_TYPE,
  OG_IMAGE_WIDTH,
  resolveSectionOgMeta,
  SITE_URL,
} from "@/lib/seo";

const LOCALES = Object.keys(I18N.locales) as Locale[];

export default function HeadDefault() {
  const pageContext = usePageContext();
  const locale = (pageContext.locale ?? I18N.defaultLocale) as Locale;

  // A 404 — including any draft slug, which resolves here via `render(404)` —
  // must not advertise itself as an indexable, canonical URL. Mark it `noindex`
  // and drop the self-referential canonical + hreflang alternates so an
  // unpublished URL carries no positive indexing signal (belt-and-suspenders
  // on top of the 404 status itself).
  const isNotFound = pageContext.is404 === true;

  // Locale-free logical pathname (no query) — the base for every alternate URL.
  const logicalPath = stripLocale(pageContext.urlPathname);
  const canonical = absoluteUrl(locale, logicalPath);

  // Reviews are only a data source for the books/movies/games detail pages —
  // the `/reviews` listing and its `@slug` pages stay browseable but must never
  // be indexed, so they're dropped from the sitemap (hyperdown.config.json) and
  // marked `noindex` here (and skip the canonical/hreflang block below).
  const isNoIndex = isNotFound || logicalPath === "/reviews" || logicalPath.startsWith("/reviews/");

  // Resolve section-level OG hero card & localized copy. On detail routes that
  // render their own `+Head.tsx` (specific articles, recipes, playlists, etc.)
  // skip emitting section OG/Twitter card tags here so the HTML never carries
  // duplicate `og:image` / `twitter:image` tags.
  const ogMeta = resolveSectionOgMeta(logicalPath, locale);
  const emitSectionOgTags = !ogMeta.hasDedicatedDetailHead || isNotFound;

  return (
    <>
      <meta name="author" content="Zau Julio" />
      <meta name="robots" content={isNoIndex ? "noindex, follow" : "index, follow"} />
      <meta name="darkreader-lock" />
      <meta name="color-scheme" content="light dark" />
      <meta name="theme-color" content="#0D0D0F" />
      <meta property="og:url" content={canonical} />
      <meta property="og:locale" content={locale === "pt" ? "pt_BR" : "en_US"} />
      {emitSectionOgTags && (
        <>
          <meta property="og:type" content="website" />
          <meta property="og:site_name" content="Zau Julio" />
          <meta property="og:image" content={ogMeta.image} />
          <meta property="og:image:width" content={String(OG_IMAGE_WIDTH)} />
          <meta property="og:image:height" content={String(OG_IMAGE_HEIGHT)} />
          <meta property="og:image:type" content={OG_IMAGE_TYPE} />
          <meta property="og:image:alt" content={ogMeta.alt} />
          <meta name="twitter:card" content="summary_large_image" />
          <meta name="twitter:creator" content="@zaujulio" />
          <meta name="twitter:title" content={ogMeta.title} />
          <meta name="twitter:description" content={ogMeta.description} />
          <meta name="twitter:image" content={ogMeta.image} />
          <meta name="twitter:image:alt" content={ogMeta.alt} />
        </>
      )}
      <meta name="google-site-verification" content="5C13FbkQmK0v7ZlaO_Q0UBHyFpFAGR_3V4Stn_7yVF0" />
      <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400..700;1,9..144,400..600&family=JetBrains+Mono:wght@400;500;600&family=Patrick+Hand&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        rel="stylesheet"
      />
      <script
        // biome-ignore lint: theme initialization before paint
        dangerouslySetInnerHTML={{
          __html: `(function(){try{var t=localStorage.getItem('zau-theme');var isDark=t!=='light';document.documentElement.classList.toggle('dark',isDark);document.documentElement.style.colorScheme=isDark?'dark':'light';var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',isDark?'#0D0D0F':'#F6F4EF');}catch(e){document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';}})();`,
        }}
      />

      {/* Per-page canonical + hreflang alternates (region tags via I18N.canonical).
          Skipped on 404s and noindex (reviews) so those URLs never claim a canonical. */}
      {!isNoIndex && (
        <>
          <link rel="canonical" href={canonical} />
          {LOCALES.map((l) => (
            <link
              key={l}
              rel="alternate"
              hrefLang={I18N.locales[l].canonical}
              href={absoluteUrl(l, logicalPath)}
            />
          ))}
          <link
            rel="alternate"
            hrefLang="x-default"
            href={absoluteUrl(I18N.defaultLocale, logicalPath)}
          />
        </>
      )}

      <script
        type="application/ld+json"
        // biome-ignore lint: structured data
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Person",
            name: "Zau Julio",
            url: SITE_URL,
            jobTitle: "Software Engineer",
            email: "zaujulio.dev@gmail.com",
            sameAs: ["https://github.com/ZauJulio", "https://linkedin.com/in/zaujulio"],
            knowsAbout: [
              "Software Engineering",
              "Full-Stack Development",
              "Machine Learning",
              "TypeScript",
              "Python",
              "C#",
              ".NET",
              "React",
            ],
          }),
        }}
      />
    </>
  );
}
