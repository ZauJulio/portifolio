import { Children, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";

import { cn } from "@/lib/utils";

import { ImageLightbox, type LightboxImageItem } from "./ZoomableImage";

function formatSlideCaption(description: string | undefined, authorSource: string): string {
  const clean = (description ?? "").trim();
  if (!clean) return authorSource;
  if (/\b(?:fonte|source)\s*:/i.test(clean)) return clean;
  return `${clean} — ${authorSource}`;
}

function extractImagesFromChildren(children: ReactNode): LightboxImageItem[] {
  const result: LightboxImageItem[] = [];
  const counts = new Map<string, number>();
  for (const child of Children.toArray(children)) {
    if (child && typeof child === "object" && "props" in child) {
      const props = child.props as Record<string, unknown>;
      const src = typeof props.src === "string" ? props.src : undefined;
      const alt = typeof props.alt === "string" ? props.alt : undefined;
      const caption =
        typeof props.title === "string"
          ? props.title
          : typeof props["data-caption"] === "string"
            ? props["data-caption"]
            : undefined;
      if (src) {
        const seen = counts.get(src) ?? 0;
        counts.set(src, seen + 1);
        result.push({ id: seen === 0 ? src : `${src}#${seen}`, src, alt, caption });
      }
    }
  }
  return result;
}

export function ImageCarousel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const { t } = useTranslation();
  const scrollRef = useRef<HTMLDivElement>(null);
  const authorSource = t(($) => $.articles.imageSourceAuthor);
  const rawImages = useMemo(() => extractImagesFromChildren(children), [children]);
  const images = useMemo(
    () =>
      rawImages.map((item) => ({
        ...item,
        caption: formatSlideCaption(item.caption || item.alt, authorSource),
      })),
    [rawImages, authorSource],
  );
  const count = images.length;
  const [active, setActive] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const scrollTo = (index: number) => {
    const el = scrollRef.current;
    if (!el || count === 0) return;
    const wrapped = ((index % count) + count) % count;
    el.scrollTo({ left: wrapped * el.offsetWidth, behavior: "smooth" });
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number((entry.target as HTMLElement).dataset.idx);
            if (!Number.isNaN(idx)) setActive(idx);
          }
        }
      },
      { root: el, threshold: 0.6 },
    );

    for (const child of el.children) observer.observe(child);
    return () => observer.disconnect();
  }, [count]);

  if (count === 0) return null;

  const activeImage = images[active] ?? images[0];

  return (
    <>
      <figure className={cn("relative my-7 mx-auto max-w-3xl select-none", className)}>
        <div className="relative">
          <div
            ref={scrollRef}
            className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-stone-900 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {images.map((item, i) => (
              <button
                key={item.id ?? item.src}
                type="button"
                data-idx={i}
                data-testid="zoomable-image-trigger"
                onClick={() => setLightboxIndex(i)}
                aria-label={`${t(($) => $.photography.zoomIn)}: ${item.alt || `${i + 1} / ${count}`}`}
                className="group relative flex w-full shrink-0 snap-center items-center justify-center cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C60000]"
              >
                <img
                  src={item.src}
                  alt={item.alt ?? ""}
                  loading="lazy"
                  className="w-full h-auto max-h-[540px] object-contain"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 bottom-3 w-8 h-8 rounded-lg bg-black/65 text-white/90 border border-white/15 backdrop-blur-md flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200 shadow-md"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </span>
              </button>
            ))}
          </div>

          {count > 1 && (
            <>
              <button
                type="button"
                aria-label={t(($) => $.photography.prevPhoto)}
                onClick={() => scrollTo(active - 1)}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl bg-black/55 hover:bg-black/80 text-white border border-white/15 backdrop-blur-md inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label={t(($) => $.photography.nextPhoto)}
                onClick={() => scrollTo(active + 1)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl bg-black/55 hover:bg-black/80 text-white border border-white/15 backdrop-blur-md inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}
        </div>

        {count > 1 && (
          <div className="mt-3 flex items-center justify-center gap-2">
            {images.map((item, i) => (
              <button
                key={`${item.id ?? item.src}-dot`}
                type="button"
                aria-label={`${i + 1} / ${count}`}
                onClick={() => scrollTo(i)}
                className={cn(
                  "h-1.5 rounded-full transition-all cursor-pointer",
                  i === active
                    ? "w-6 bg-[#C60000] dark:bg-[#F87171]"
                    : "w-1.5 bg-stone-400/50 dark:bg-stone-600 hover:bg-stone-500",
                )}
              />
            ))}
          </div>
        )}

        {activeImage?.caption && (
          <figcaption
            data-testid="carousel-caption"
            className="mt-2.5 text-center text-xs font-serif italic text-stone-500 dark:text-stone-400 px-2"
          >
            {activeImage.caption}
          </figcaption>
        )}
      </figure>

      {lightboxIndex !== null && (
        <ImageLightbox
          images={images}
          activeIndex={lightboxIndex}
          onChangeIndex={setLightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </>
  );
}
