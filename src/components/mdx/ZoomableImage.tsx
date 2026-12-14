import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import { ChevronLeft, ChevronRight, Maximize2, RotateCcw, X, ZoomIn, ZoomOut } from "lucide-react";

import { SmartImage } from "@/components/design/SmartImage";

import {
  clampPanOffset,
  clampZoom,
  formatZoomPercent,
  MAX_ZOOM,
  MIN_ZOOM,
  stepZoom,
  wheelZoom,
  type Point2D,
} from "./zoomUtils";

export interface LightboxImageItem {
  id?: string;
  src: string;
  alt?: string;
  caption?: string;
}

interface ImageLightboxProps {
  images: LightboxImageItem[];
  activeIndex: number;
  onChangeIndex?: (index: number) => void;
  onClose: () => void;
}

/**
 * Full-viewport editorial gallery lightbox with smooth zoom (+ / - / wheel / double-click / pinch),
 * bounded pointer panning, keyboard shortcuts (Esc, +, -, 0, ←, →), and optional multi-image carousel nav.
 */
export function ImageLightbox({ images, activeIndex, onChangeIndex, onClose }: ImageLightboxProps) {
  const { t } = useTranslation();
  const [scale, setScale] = useState(MIN_ZOOM);
  const [offset, setOffset] = useState<Point2D>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const didDragRef = useRef(false);
  const lastPointerRef = useRef<Point2D>({ x: 0, y: 0 });
  const activePointersRef = useRef<Map<number, Point2D>>(new Map());
  const pinchStartDistanceRef = useRef<number | null>(null);
  const pinchStartScaleRef = useRef<number>(MIN_ZOOM);

  const count = images.length;
  const current = images[activeIndex] ?? images[0];

  const resetTransform = useCallback(() => {
    setScale(MIN_ZOOM);
    setOffset({ x: 0, y: 0 });
  }, []);

  const applyScale = useCallback((nextScaleRaw: number) => {
    const nextScale = clampZoom(nextScaleRaw);
    setScale(nextScale);
    if (nextScale <= MIN_ZOOM) {
      setOffset({ x: 0, y: 0 });
    } else {
      const rect = stageRef.current?.getBoundingClientRect();
      if (rect) {
        setOffset((prev) => clampPanOffset(prev, nextScale, rect.width, rect.height));
      }
    }
  }, []);

  const navigate = useCallback(
    (delta: number) => {
      if (count <= 1 || !onChangeIndex) return;
      const nextIdx = (((activeIndex + delta) % count) + count) % count;
      onChangeIndex(nextIdx);
      resetTransform();
    },
    [activeIndex, count, onChangeIndex, resetTransform],
  );

  // Lock page scroll & handle keyboard controls while open
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        applyScale(stepZoom(scale, 1));
      } else if (event.key === "-" || event.key === "_") {
        event.preventDefault();
        applyScale(stepZoom(scale, -1));
      } else if (event.key === "0") {
        event.preventDefault();
        resetTransform();
      } else if (event.key === "ArrowLeft") {
        navigate(-1);
      } else if (event.key === "ArrowRight") {
        navigate(1);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [applyScale, navigate, onClose, resetTransform, scale]);

  if (!current || typeof document === "undefined") return null;

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (activePointersRef.current.size === 2) {
      const pts = [...activePointersRef.current.values()];
      pinchStartDistanceRef.current = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchStartScaleRef.current = scale;
      draggingRef.current = false;
      setIsDragging(false);
      return;
    }

    if (scale <= MIN_ZOOM) return;
    draggingRef.current = true;
    didDragRef.current = false;
    setIsDragging(true);
    lastPointerRef.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (activePointersRef.current.has(event.pointerId)) {
      activePointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }

    if (activePointersRef.current.size === 2 && pinchStartDistanceRef.current) {
      const pts = [...activePointersRef.current.values()];
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const ratio = dist / pinchStartDistanceRef.current;
      applyScale(pinchStartScaleRef.current * ratio);
      return;
    }

    if (!draggingRef.current || scale <= MIN_ZOOM) return;

    const dx = event.clientX - lastPointerRef.current.x;
    const dy = event.clientY - lastPointerRef.current.y;
    lastPointerRef.current = { x: event.clientX, y: event.clientY };

    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
      didDragRef.current = true;
    }

    const rect = stageRef.current?.getBoundingClientRect();
    setOffset((prev) => {
      const next = { x: prev.x + dx, y: prev.y + dy };
      return rect ? clampPanOffset(next, scale, rect.width, rect.height) : next;
    });
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(event.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchStartDistanceRef.current = null;
    }
    draggingRef.current = false;
    setIsDragging(false);
  };

  const toggleQuickZoom = () => {
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }
    if (scale > MIN_ZOOM) {
      resetTransform();
    } else {
      applyScale(2);
    }
  };

  const isZoomed = scale > MIN_ZOOM;
  const displayCaption = current.caption || current.alt;

  return createPortal(
    <dialog
      open
      data-testid="image-zoom-lightbox"
      aria-modal="true"
      aria-label={displayCaption || t(($) => $.photography.zoomIn)}
      className="fixed inset-0 z-[100000] m-0 max-w-none max-h-none w-full h-full border-0 p-0 flex flex-col bg-[#09090B]/92 backdrop-blur-xl text-stone-100 select-none"
    >
      {/* Top Minimal Gallery HUD */}
      <div className="relative z-20 flex items-center justify-between gap-4 px-4 sm:px-6 py-3.5 border-b border-white/10 bg-black/35">
        <div className="min-w-0 flex items-center gap-3">
          {count > 1 && (
            <span className="font-mono text-xs text-stone-400 tabular-nums shrink-0">
              {String(activeIndex + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
            </span>
          )}
          {displayCaption && (
            <p className="text-xs sm:text-sm text-stone-200 truncate">{displayCaption}</p>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="inline-flex items-center rounded-xl border border-white/15 bg-white/8 backdrop-blur-md p-1">
            <button
              type="button"
              data-testid="lightbox-zoom-out"
              onClick={() => applyScale(stepZoom(scale, -1))}
              disabled={scale <= MIN_ZOOM}
              aria-label={t(($) => $.photography.zoomOut)}
              title={t(($) => $.photography.zoomOut)}
              className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-stone-200 hover:bg-white/12 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" />
            </button>

            <button
              type="button"
              data-testid="lightbox-zoom-level"
              onClick={resetTransform}
              title={t(($) => $.photography.resetCenter)}
              className="min-w-[52px] h-8 px-2 rounded-lg text-xs font-mono tabular-nums text-stone-200 hover:bg-white/12 transition-colors cursor-pointer"
            >
              {formatZoomPercent(scale)}
            </button>

            <button
              type="button"
              data-testid="lightbox-zoom-in"
              onClick={() => applyScale(stepZoom(scale, 1))}
              disabled={scale >= MAX_ZOOM}
              aria-label={t(($) => $.photography.zoomIn)}
              title={t(($) => $.photography.zoomIn)}
              className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-stone-200 hover:bg-white/12 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>

            {isZoomed && (
              <button
                type="button"
                data-testid="lightbox-zoom-reset"
                onClick={resetTransform}
                aria-label={t(($) => $.photography.resetCenter)}
                title={t(($) => $.photography.resetCenter)}
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-stone-200 hover:bg-white/12 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            data-testid="lightbox-close"
            onClick={onClose}
            aria-label={t(($) => $.common.close)}
            title={t(($) => $.common.close)}
            className="w-10 h-10 rounded-xl border border-white/15 bg-white/8 hover:bg-[#C60000] hover:border-[#C60000] text-stone-100 inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Zoom & Pan Viewport */}
      <div
        ref={stageRef}
        className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden p-4 sm:p-8 touch-none"
        onWheel={(event) => {
          event.preventDefault();
          applyScale(wheelZoom(scale, event.deltaY));
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <button
          type="button"
          aria-label={t(($) => $.common.close)}
          onClick={onClose}
          className="absolute inset-0 z-0 cursor-default bg-transparent border-0"
        />

        {count > 1 && (
          <>
            <button
              type="button"
              aria-label={t(($) => $.photography.prevPhoto)}
              onClick={(e) => {
                e.stopPropagation();
                navigate(-1);
              }}
              className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-xl border border-white/15 bg-black/55 hover:bg-black/80 text-white backdrop-blur-md inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              aria-label={t(($) => $.photography.nextPhoto)}
              onClick={(e) => {
                e.stopPropagation();
                navigate(1);
              }}
              className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-xl border border-white/15 bg-black/55 hover:bg-black/80 text-white backdrop-blur-md inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        <button
          type="button"
          aria-label={isZoomed ? t(($) => $.photography.zoomOut) : t(($) => $.photography.zoomIn)}
          onClick={toggleQuickZoom}
          className={`relative z-10 border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-white/70 ${
            isDragging
              ? "transition-none cursor-grabbing"
              : "transition-transform duration-200 ease-out"
          } ${isZoomed && !isDragging ? "cursor-grab" : ""} ${!isZoomed ? "cursor-zoom-in" : ""}`}
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
          }}
        >
          <img
            src={current.src}
            alt={current.alt ?? ""}
            draggable={false}
            className="max-w-[92vw] max-h-[82vh] object-contain rounded-lg shadow-2xl pointer-events-none"
          />
        </button>
      </div>

      {/* Bottom Indicator Bar for Multi-Image Galleries */}
      {count > 1 && (
        <div className="relative z-20 flex items-center justify-center gap-2 pb-4 pt-1">
          {images.map((item, idx) => (
            <button
              key={item.id ?? item.src}
              type="button"
              aria-label={`${idx + 1} / ${count}`}
              onClick={() => {
                onChangeIndex?.(idx);
                resetTransform();
              }}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                idx === activeIndex ? "w-6 bg-white" : "w-1.5 bg-white/35 hover:bg-white/60"
              }`}
            />
          ))}
        </div>
      )}
    </dialog>,
    document.body,
  );
}

export interface ZoomableImageProps {
  src: string;
  alt?: string;
  caption?: string;
  className?: string;
  imgClassName?: string;
  fill?: boolean;
  showCaption?: boolean;
  showAuthorSource?: boolean;
  loading?: "lazy" | "eager";
}

/**
 * Tactile zoomable editorial image wrapper used for article covers, inline MDX figures,
 * and subject posters. Opens the shared `ImageLightbox` on click.
 */
export function ZoomableImage({
  src,
  alt = "",
  caption,
  className = "",
  imgClassName = "",
  fill = false,
  showCaption = false,
  showAuthorSource = false,
  loading = "lazy",
}: ZoomableImageProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  const authorSource = t(($) => $.articles.imageSourceAuthor);
  const rawCaption = (caption || alt || "").trim();
  const resolvedCaption = showAuthorSource
    ? rawCaption
      ? /\b(?:fonte|source)\s*:/i.test(rawCaption)
        ? rawCaption
        : `${rawCaption} — ${authorSource}`
      : authorSource
    : rawCaption;

  const label = alt || resolvedCaption || t(($) => $.photography.zoomIn);
  const lightboxImages: LightboxImageItem[] = [{ src, alt, caption: resolvedCaption || undefined }];

  const trigger = (
    <button
      type="button"
      data-testid="zoomable-image-trigger"
      onClick={() => setOpen(true)}
      aria-label={`${t(($) => $.photography.zoomIn)}: ${label}`}
      className={`group relative block overflow-hidden text-left cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C60000] ${
        fill
          ? "w-full h-full"
          : "w-full rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-stone-900 shadow-xs"
      } ${className}`}
    >
      {fill ? (
        <SmartImage
          src={src}
          alt={alt}
          fallbackTitle={alt}
          darkFallback
          loading={loading}
          className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02] ${imgClassName}`}
        />
      ) : (
        <img
          src={src}
          alt={alt}
          loading={loading}
          className={`w-full h-auto max-h-[620px] object-contain mx-auto transition-transform duration-300 group-hover:scale-[1.01] ${imgClassName}`}
        />
      )}

      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-3 bottom-3 w-8 h-8 rounded-lg bg-black/65 text-white/90 border border-white/15 backdrop-blur-md flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200 shadow-md"
      >
        <Maximize2 className="w-3.5 h-3.5" />
      </span>
    </button>
  );

  return (
    <>
      {fill ? (
        trigger
      ) : (
        <figure className="my-7 mx-auto flex flex-col items-center">
          {trigger}
          {(showCaption || showAuthorSource) && resolvedCaption && (
            <figcaption className="mt-2.5 text-center text-xs font-serif italic text-stone-500 dark:text-stone-400">
              {resolvedCaption}
            </figcaption>
          )}
        </figure>
      )}

      {open && (
        <ImageLightbox images={lightboxImages} activeIndex={0} onClose={() => setOpen(false)} />
      )}
    </>
  );
}
