const preloadedUrls = new Set<string>();

/**
 * Eagerly preloads image URLs into browser cache with controlled concurrency
 * so Photography and Movies render instantaneously without stalling the main thread.
 */
export function preloadImages(urls: string[], highPriorityCount = 12): void {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return;

  const unique = urls.filter((u) => Boolean(u) && !preloadedUrls.has(u));
  if (unique.length === 0) return;

  const immediate = unique.slice(0, highPriorityCount);
  const deferred = unique.slice(highPriorityCount);

  const loadOne = (url: string, highPriority: boolean) => {
    if (preloadedUrls.has(url)) return;
    preloadedUrls.add(url);
    const img = new Image();
    img.decoding = 'async';
    if (highPriority && 'fetchPriority' in img) {
      (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority = 'high';
    }
    img.src = url;
  };

  for (const url of immediate) {
    loadOne(url, true);
  }

  if (deferred.length > 0) {
    const schedule =
      typeof window.requestIdleCallback === 'function'
        ? (fn: () => void) => window.requestIdleCallback(fn, { timeout: 600 })
        : (fn: () => void) => window.setTimeout(fn, 60);

    schedule(() => {
      for (const url of deferred) {
        loadOne(url, false);
      }
    });
  }
}

/**
 * Maps a full-resolution photo path ("/photos/album/file.jpg") to its fast WebP board thumbnail
 * ("/photos-thumb/album/file.webp") for instantaneous Infinite Board loading.
 */
export function getPhotoThumbnailSrc(src: string): string {
  if (!src.startsWith('/photos/')) return src;
  return src
    .replace(/^\/photos\//, '/photos-thumb/')
    .replace(/\.(jpg|jpeg)$/i, '.webp');
}
