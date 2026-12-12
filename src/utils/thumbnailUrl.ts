const THUMB_PREFIXES = [
  { source: "/photos/", target: "/thumbs/photos/" },
  { source: "/covers/", target: "/thumbs/covers/" },
  { source: "/recipes/", target: "/thumbs/recipes/" },
] as const;

const RASTER_EXT_RE = /\.(jpe?g|png|webp|avif)$/i;

/**
 * Resolves a local raster asset URL (`/photos/...`, `/covers/...`, `/recipes/...`)
 * to its build-generated WebP thumbnail under `/thumbs/...`.
 * External URLs, SVGs, and already-thumbnailed paths are returned unchanged.
 */
export function getThumbnailSrc(src?: string | null): string {
  if (!src) return "";
  if (src.startsWith("/thumbs/") || !src.startsWith("/")) return src;

  const [pathPart, suffix = ""] = src.split(/(?=[?#])/);
  if (!RASTER_EXT_RE.test(pathPart)) return src;

  for (const mapping of THUMB_PREFIXES) {
    if (pathPart.startsWith(mapping.source)) {
      const rest = pathPart.slice(mapping.source.length).replace(RASTER_EXT_RE, ".webp");
      return `${mapping.target}${rest}${suffix}`;
    }
  }

  return src;
}
