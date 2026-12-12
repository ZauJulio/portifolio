const preloadedUrls = new Set<string>();
const inFlightUrls = new Set<string>();

/**
 * Eagerly fetches and decodes images in the background so subsequent mounts
 * render instantly from browser cache without visible loading flash.
 */
export function preloadImages(urls: readonly string[], maxConcurrent = 6): void {
  if (typeof window === "undefined") return;

  const queue = urls.filter(
    (url) => Boolean(url) && !preloadedUrls.has(url) && !inFlightUrls.has(url),
  );
  if (queue.length === 0) return;

  let cursor = 0;
  const workerCount = Math.min(maxConcurrent, queue.length);

  const pump = () => {
    if (cursor >= queue.length) return;
    const url = queue[cursor++];
    if (!url || preloadedUrls.has(url) || inFlightUrls.has(url)) {
      pump();
      return;
    }

    inFlightUrls.add(url);
    const img = new Image();
    img.decoding = "async";
    const done = () => {
      inFlightUrls.delete(url);
      preloadedUrls.add(url);
      pump();
    };
    img.onload = done;
    img.onerror = done;
    img.src = url;
  };

  for (let i = 0; i < workerCount; i += 1) {
    pump();
  }
}

export function isImagePreloaded(url: string): boolean {
  return preloadedUrls.has(url);
}
