import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import enPhotographyJson from "@content/photography/en/photography.json";
import ptBRPhotographyJson from "@content/photography/pt-BR/photography.json";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  FolderOpen,
  Image as ImageIcon,
  Menu,
  Minus,
  Plus,
  Search,
  Share2,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { SmartImage } from "@/components/design/SmartImage";
import type { Locale } from "@/i18n";
import { formatDateShort } from "@/utils/dateFormat";
import { formatVisitCount, trackPathVisit, usePathCount } from "@/utils/editorialAnalytics";
import { preloadImages } from "@/utils/imagePreloader";
import {
  buildMasonryTile,
  clampZoom,
  getVisibleInfiniteInstances,
  interleaveMixedAspectRatios,
  type VisibleInfiniteItem,
} from "@/utils/infiniteCanvas";
import { recordPhotoAspectRatio, resolvePhotoAspectRatio } from "@/utils/photoAspectRatio";
import { getThumbnailSrc } from "@/utils/thumbnailUrl";

import type { Album, Photo } from "@indago/hyper-json";

interface PhotographyPageProps {
  locale: Locale;
}

interface BoardPhoto extends Photo {
  title: string;
  aspectRatio: number;
  albumId: string;
  albumName: string;
  albumLocation: string;
}

const DRAG_THRESHOLD_PX = 6;
const IDLE_DRIFT_DELAY_MS = 3200;
const IDLE_DRIFT_SPEED_PX = 10;
const OPENED_PHOTOS_STORAGE_KEY = "zau-opened-photos-v1";
// Discreet Polaroid border metrics applied once a photo has been opened
const POLAROID_PAD_X = 6;
const POLAROID_PAD_TOP = 6;
const POLAROID_PAD_BOTTOM = 22;

function loadOpenedPhotoIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(OPENED_PHOTOS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((item): item is string => typeof item === "string"));
    }
  } catch {
    // ignore storage errors
  }
  return new Set();
}

function persistOpenedPhotoIds(ids: Set<string>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(OPENED_PHOTOS_STORAGE_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // ignore storage errors
  }
}

function getDefaultZoom(): number {
  if (typeof window === "undefined") return 1;
  return window.innerWidth < 768 ? 0.6 : 1;
}

function syncPhotoQueryParam(photoId: string | null) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (photoId) {
    url.searchParams.set("photo", photoId);
  } else {
    url.searchParams.delete("photo");
  }
  const nextUrl = `${url.pathname}${url.search}${url.hash}`;
  if (nextUrl !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
    window.history.replaceState({}, "", nextUrl);
  }
}

function PhotoViewCounter({ photoId, locale }: { photoId: string; locale: Locale }) {
  const count = usePathCount(`/photography/${photoId}`, false, "photo");
  const displayCount = Math.max(1, count);
  return (
    <span
      data-testid="photo-view-count"
      aria-label={
        locale === "pt"
          ? `${formatVisitCount(displayCount, locale)} visualizações`
          : `${formatVisitCount(displayCount, locale)} views`
      }
      className="inline-flex items-center gap-1.5 h-8 px-2 text-xs font-mono tabular-nums text-stone-300"
    >
      <Eye className="w-3.5 h-3.5 text-stone-400" aria-hidden="true" />
      <span>{formatVisitCount(displayCount, locale)}</span>
    </span>
  );
}

export function PhotographyPage({ locale }: PhotographyPageProps) {
  const { t } = useTranslation();
  const albums: Album[] = useMemo(
    () => (locale === "pt" ? ptBRPhotographyJson.albums : enPhotographyJson.albums),
    [locale],
  );
  const [measuredRatios, setMeasuredRatios] = useState<Record<string, number>>({});

  const allPhotos: BoardPhoto[] = useMemo(() => {
    const items: BoardPhoto[] = [];
    for (const album of albums) {
      for (const photo of album.photos) {
        items.push({
          ...photo,
          title: photo.title || photo.alt,
          aspectRatio: measuredRatios[photo.src] ?? resolvePhotoAspectRatio(photo.src),
          albumId: album.id,
          albumName: album.name,
          albumLocation: album.location || "",
        });
      }
    }
    return items;
  }, [albums, measuredRatios]);

  const handleImageLoaded = useCallback((src: string, img: HTMLImageElement) => {
    const ratio = recordPhotoAspectRatio(src, img.naturalWidth, img.naturalHeight);
    if (!ratio) return;
    setMeasuredRatios((prev) => {
      const existing = prev[src] ?? resolvePhotoAspectRatio(src);
      if (Math.abs(existing - ratio) < 0.01) return prev;
      return { ...prev, [src]: ratio };
    });
  }, []);

  const [selectedAlbumId, setSelectedAlbumId] = useState<string>("all");
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [camera, setCamera] = useState({ x: 760, y: 420 });
  const [zoom, setZoom] = useState<number>(1);
  const [viewport, setViewport] = useState({ width: 1440, height: 820 });
  const [isDragging, setIsDragging] = useState(false);
  const [activePhotoId, setActivePhotoId] = useState<string | null>(null);
  const activePhoto = useMemo(
    () => (activePhotoId ? (allPhotos.find((p) => p.id === activePhotoId) ?? null) : null),
    [activePhotoId, allPhotos],
  );
  const [openedPhotoIds, setOpenedPhotoIds] = useState<Set<string>>(() => new Set());
  const [copiedShare, setCopiedShare] = useState(false);
  const [idleDriftActive, setIdleDriftActive] = useState(false);

  // Desktop custom viewfinder cursor visibility (position updated via ref for 0 React re-renders)
  const [cursorVisible, setCursorVisible] = useState(false);
  const [cursorOverControl, setCursorOverControl] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const filmstripRef = useRef<HTMLDivElement>(null);
  const colGroupRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const colAnimsRef = useRef<Map<number, Animation>>(new Map());
  const colProgressMsRef = useRef<Map<number, number>>(new Map());
  const idleTimerRef = useRef<number | null>(null);
  const driftActiveRef = useRef(false);
  const activeModalOrMenuRef = useRef(false);

  useEffect(() => {
    activeModalOrMenuRef.current = Boolean(activePhoto || menuOpen);
  }, [activePhoto, menuOpen]);

  const dragStateRef = useRef<{
    pressed: boolean;
    dragging: boolean;
    captured: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    originCamX: number;
    originCamY: number;
    movedDistance: number;
  }>({
    pressed: false,
    dragging: false,
    captured: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    originCamX: 0,
    originCamY: 0,
    movedDistance: 0,
  });

  const filteredPhotos = useMemo(() => {
    const pool =
      selectedAlbumId === "all"
        ? allPhotos
        : allPhotos.filter((p) => p.albumId === selectedAlbumId);
    return interleaveMixedAspectRatios(pool);
  }, [allPhotos, selectedAlbumId]);

  const carouselPhotos = useMemo(() => {
    if (!activePhoto) return filteredPhotos;
    if (filteredPhotos.some((p) => p.id === activePhoto.id)) return filteredPhotos;
    return allPhotos;
  }, [activePhoto, filteredPhotos, allPhotos]);

  const activePhotoIndex = useMemo(() => {
    if (!activePhoto) return -1;
    return carouselPhotos.findIndex((p) => p.id === activePhoto.id);
  }, [activePhoto, carouselPhotos]);

  const activeAlbum = useMemo(
    () => albums.find((a) => a.id === selectedAlbumId) || null,
    [albums, selectedAlbumId],
  );

  // Preload full-resolution adjacent photos whenever carousel lightbox is open
  useEffect(() => {
    if (!activePhoto || carouselPhotos.length === 0) return;
    const idx = carouselPhotos.findIndex((p) => p.id === activePhoto.id);
    if (idx < 0) return;
    const nextPhoto = carouselPhotos[(idx + 1) % carouselPhotos.length];
    const prevPhoto = carouselPhotos[(idx - 1 + carouselPhotos.length) % carouselPhotos.length];
    preloadImages([activePhoto.src, nextPhoto.src, prevPhoto.src], 3);
  }, [activePhoto, carouselPhotos]);

  const selectActivePhoto = useCallback((photo: BoardPhoto | null) => {
    setActivePhotoId(photo?.id ?? null);
    setCopiedShare(false);
    if (photo) {
      setOpenedPhotoIds((prev) => {
        if (prev.has(photo.id)) return prev;
        const next = new Set(prev);
        next.add(photo.id);
        persistOpenedPhotoIds(next);
        return next;
      });
      syncPhotoQueryParam(photo.id);
      trackPathVisit(`/photography/${photo.id}`, {
        category: "photo",
        title: photo.title,
        forceIncrement: true,
      });
    } else {
      syncPhotoQueryParam(null);
    }
  }, []);

  // Support shared URL: /photography?photo=<id> on initial mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    const sharedId = new URLSearchParams(window.location.search).get("photo");
    if (!sharedId) return;
    const matched = allPhotos.find((p) => p.id === sharedId);
    if (matched) {
      queueMicrotask(() => selectActivePhoto(matched));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matchedAlbums = albums.filter((album) => {
      if (!q) return true;
      return (
        album.name.toLowerCase().includes(q) ||
        (album.location || "").toLowerCase().includes(q) ||
        album.description.toLowerCase().includes(q)
      );
    });
    const matchedPhotos = allPhotos
      .filter((photo) => {
        if (!q) return selectedAlbumId === "all" || photo.albumId === selectedAlbumId;
        return (
          photo.title.toLowerCase().includes(q) ||
          photo.alt.toLowerCase().includes(q) ||
          photo.albumName.toLowerCase().includes(q) ||
          (photo.occasion || "").toLowerCase().includes(q) ||
          (photo.tags || []).some((tag) => tag.toLowerCase().includes(q))
        );
      })
      .slice(0, q ? 20 : 12);

    return { matchedAlbums, matchedPhotos };
  }, [albums, allPhotos, searchQuery, selectedAlbumId]);

  // Authentic mixed-aspect-ratio per-column gapless mosaic masonry (compact tiles on mobile)
  const tileLayout = useMemo(() => {
    const isMobile = viewport.width < 768;
    const cols = filteredPhotos.length >= 24 ? 6 : Math.min(5, Math.max(3, filteredPhotos.length));
    const ratios = filteredPhotos.map((p) => p.aspectRatio);
    return buildMasonryTile(
      filteredPhotos.length,
      cols,
      isMobile ? 196 : 272,
      isMobile ? 14 : 18,
      ratios,
    );
  }, [filteredPhotos, viewport.width]);

  const tileLayoutRef = useRef(tileLayout);
  useEffect(() => {
    tileLayoutRef.current = tileLayout;
  }, [tileLayout]);

  // Bind GPU-composited Web Animations API (WAAPI) linear drift per column for native 60-120fps smoothness
  const ensureColumnAnimation = useCallback((colIdx: number, el: HTMLDivElement) => {
    const colHeight = tileLayoutRef.current.columns[colIdx]?.totalHeight ?? 0;
    if (colHeight <= 0 || typeof el.animate !== "function") return null;

    const existing = colAnimsRef.current.get(colIdx);
    if (existing && existing.effect instanceof KeyframeEffect && existing.effect.target === el) {
      return existing;
    }

    existing?.cancel();
    const direction = colIdx % 2 === 0 ? -1 : 1;
    const durationMs = Math.max(1000, (colHeight / IDLE_DRIFT_SPEED_PX) * 1000);
    const anim = el.animate(
      [
        { transform: "translate3d(0, 0px, 0)" },
        { transform: `translate3d(0, ${direction * colHeight}px, 0)` },
      ],
      {
        duration: durationMs,
        iterations: Infinity,
        easing: "linear",
      },
    );

    const savedTime = colProgressMsRef.current.get(colIdx) ?? 0;
    anim.currentTime = savedTime % durationMs;
    if (!driftActiveRef.current) {
      anim.pause();
    }
    colAnimsRef.current.set(colIdx, anim);
    return anim;
  }, []);

  const stopIdleDrift = useCallback(() => {
    colAnimsRef.current.forEach((anim, colIdx) => {
      if (typeof anim.currentTime === "number" && Number.isFinite(anim.currentTime)) {
        colProgressMsRef.current.set(colIdx, anim.currentTime);
      }
      anim.pause();
    });
    if (driftActiveRef.current) {
      driftActiveRef.current = false;
      setIdleDriftActive(false);
    }
  }, []);

  const resetColumnDrift = useCallback(() => {
    colAnimsRef.current.forEach((anim) => anim.cancel());
    colAnimsRef.current.clear();
    colProgressMsRef.current.clear();
    colGroupRefs.current.forEach((el) => {
      el.style.transform = "translate3d(0, 0px, 0)";
    });
  }, []);

  const scheduleIdleDrift = useCallback(() => {
    if (typeof window === "undefined") return;
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion || activeModalOrMenuRef.current) return;

    idleTimerRef.current = window.setTimeout(() => {
      if (activeModalOrMenuRef.current || dragStateRef.current.pressed) return;
      driftActiveRef.current = true;
      setIdleDriftActive(true);
      colGroupRefs.current.forEach((el, colIdx) => {
        const anim = ensureColumnAnimation(colIdx, el);
        anim?.play();
      });
    }, IDLE_DRIFT_DELAY_MS);
  }, [ensureColumnAnimation]);

  const registerUserActivity = useCallback(() => {
    stopIdleDrift();
    scheduleIdleDrift();
  }, [stopIdleDrift, scheduleIdleDrift]);

  // Start idle timer on mount, pause immediately on any pointer/wheel/touch/key movement
  useEffect(() => {
    if (activePhoto || menuOpen) {
      stopIdleDrift();
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
      return;
    }

    scheduleIdleDrift();

    const onActivity = () => registerUserActivity();
    window.addEventListener("pointermove", onActivity, { passive: true });
    window.addEventListener("pointerdown", onActivity, { passive: true });
    window.addEventListener("wheel", onActivity, { passive: true });
    window.addEventListener("touchstart", onActivity, { passive: true });
    window.addEventListener("keydown", onActivity, { passive: true });

    return () => {
      window.removeEventListener("pointermove", onActivity);
      window.removeEventListener("pointerdown", onActivity);
      window.removeEventListener("wheel", onActivity);
      window.removeEventListener("touchstart", onActivity);
      window.removeEventListener("keydown", onActivity);
      stopIdleDrift();
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
    };
  }, [activePhoto, menuOpen, registerUserActivity, scheduleIdleDrift, stopIdleDrift]);

  // Reset GPU animations when album or column geometry changes so wraps match exact column height
  useEffect(() => {
    const animsMap = colAnimsRef.current;
    resetColumnDrift();
    return () => {
      animsMap.forEach((anim) => anim.cancel());
      animsMap.clear();
    };
  }, [selectedAlbumId, tileLayout, resetColumnDrift]);

  useEffect(() => {
    const el = containerRef.current;
    const updateSize = () => {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setViewport({
        width: Math.max(320, Math.round(rect.width)),
        height: Math.max(420, Math.round(rect.height)),
      });
    };

    const rafId = window.requestAnimationFrame(() => {
      const initialZoom = getDefaultZoom();
      if (initialZoom !== 1) setZoom(initialZoom);
      const savedOpened = loadOpenedPhotoIds();
      if (savedOpened.size > 0) setOpenedPhotoIds(savedOpened);
      updateSize();
    });

    if (!el) {
      return () => window.cancelAnimationFrame(rafId);
    }
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  // Close searchable dropdown when clicking outside
  useEffect(() => {
    if (!menuOpen) return;
    const timer = window.setTimeout(() => searchInputRef.current?.focus(), 60);
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("mousedown", onOutside);
    };
  }, [menuOpen]);

  // Scroll active thumbnail into view inside the carousel filmstrip
  useEffect(() => {
    if (!activePhoto || !filmstripRef.current) return;
    const activeThumb = filmstripRef.current.querySelector<HTMLButtonElement>(
      `[data-thumb-id="${activePhoto.id}"]`,
    );
    activeThumb?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [activePhoto]);

  // Keyboard panning, dropdown escape & carousel navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activePhoto) {
        if (e.key === "Escape") {
          selectActivePhoto(null);
        } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          const idx = carouselPhotos.findIndex((p) => p.id === activePhoto.id);
          if (idx >= 0) {
            const nextIdx =
              e.key === "ArrowRight"
                ? (idx + 1) % carouselPhotos.length
                : (idx - 1 + carouselPhotos.length) % carouselPhotos.length;
            selectActivePhoto(carouselPhotos[nextIdx]);
          }
        }
        return;
      }

      if (menuOpen) {
        if (e.key === "Escape") setMenuOpen(false);
        return;
      }

      const tagName = (document.activeElement?.tagName || "").toLowerCase();
      if (tagName === "input" || tagName === "textarea") return;

      const step = 120 / zoom;
      if (e.key === "ArrowRight" || e.key === "d") {
        setCamera((c) => ({ ...c, x: c.x + step }));
      } else if (e.key === "ArrowLeft" || e.key === "a") {
        setCamera((c) => ({ ...c, x: c.x - step }));
      } else if (e.key === "ArrowDown" || e.key === "s") {
        setCamera((c) => ({ ...c, y: c.y + step }));
      } else if (e.key === "ArrowUp" || e.key === "w") {
        setCamera((c) => ({ ...c, y: c.y - step }));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activePhoto, carouselPhotos, menuOpen, zoom, selectActivePhoto]);

  const zoomRef = useRef(zoom);
  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        const delta = -e.deltaY * 0.0015;
        setZoom((prev) => clampZoom(prev + delta));
      } else {
        const currentZoom = zoomRef.current;
        setCamera((prev) => ({
          x: prev.x + e.deltaX / currentZoom,
          y: prev.y + e.deltaY / currentZoom,
        }));
      }
    };
    el.addEventListener("wheel", onNativeWheel, { passive: false });
    return () => el.removeEventListener("wheel", onNativeWheel);
  }, []);

  const updateCursorPosition = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    lastPointerRef.current = { x, y };
    if (cursorRef.current) {
      cursorRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    }
    if (e.pointerType !== "touch") {
      const overCtrl = Boolean((e.target as HTMLElement).closest('[data-board-control="true"]'));
      setCursorOverControl((prev) => (prev === overCtrl ? prev : overCtrl));
      setCursorVisible((prev) => (prev === !overCtrl ? prev : !overCtrl));
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('[data-board-control="true"]')) return;
    updateCursorPosition(e);
    dragStateRef.current = {
      pressed: true,
      dragging: false,
      captured: false,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originCamX: camera.x,
      originCamY: camera.y,
      movedDistance: 0,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    updateCursorPosition(e);
    const drag = dragStateRef.current;
    if (!drag.pressed || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const dist = Math.hypot(dx, dy);
    drag.movedDistance = dist;

    if (!drag.dragging && dist > DRAG_THRESHOLD_PX) {
      drag.dragging = true;
      setIsDragging(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.captured = true;
      } catch {
        // ignore if unavailable
      }
    }

    if (drag.dragging) {
      setCamera({
        x: drag.originCamX - dx / zoom,
        y: drag.originCamY - dy / zoom,
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.pressed || drag.pointerId !== e.pointerId) return;
    drag.pressed = false;
    if (drag.dragging) {
      drag.dragging = false;
      setIsDragging(false);
    }
    if (drag.captured) {
      drag.captured = false;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }
    }
    // Reset movedDistance after the synchronous click event fires so a prior drag
    // suppresses only its own release click and never blocks later keyboard clicks.
    window.setTimeout(() => {
      if (!dragStateRef.current.pressed) {
        dragStateRef.current.movedDistance = 0;
      }
    }, 0);
  };

  const handlePointerLeave = () => {
    setCursorVisible(false);
    lastPointerRef.current = null;
  };

  // Extra vertical overscan covers a full column wrap cycle so alternating idle drift never exposes blank space
  const visibleInstances = useMemo(
    () =>
      getVisibleInfiniteInstances({
        layout: tileLayout,
        cameraX: camera.x,
        cameraY: camera.y,
        viewportWidth: viewport.width,
        viewportHeight: viewport.height,
        zoom,
        overscan: Math.round((tileLayout.tileHeight + 280) * zoom),
      }),
    [tileLayout, camera.x, camera.y, viewport.width, viewport.height, zoom],
  );

  // Group rendered tiles by column index so each column glides on its own GPU-composited transform layer
  const visibleByColumn = useMemo(() => {
    const colCount = tileLayout.columns.length;
    const groups: VisibleInfiniteItem[][] = Array.from({ length: colCount }, () => []);
    for (const inst of visibleInstances) {
      const colIdx = tileLayout.items[inst.itemIndex]?.column ?? 0;
      if (groups[colIdx]) {
        groups[colIdx].push(inst);
      }
    }
    return groups;
  }, [visibleInstances, tileLayout]);

  const openPhotoIfNotDragged = (photo: BoardPhoto) => {
    if (dragStateRef.current.movedDistance > DRAG_THRESHOLD_PX) return;
    selectActivePhoto(photo);
  };

  const stepLightbox = (dir: 1 | -1) => {
    if (!activePhoto || carouselPhotos.length === 0) return;
    const idx = carouselPhotos.findIndex((p) => p.id === activePhoto.id);
    if (idx < 0) return;
    const nextIdx = (idx + dir + carouselPhotos.length) % carouselPhotos.length;
    selectActivePhoto(carouselPhotos[nextIdx]);
  };

  const handleSharePhoto = async () => {
    if (!activePhoto || typeof window === "undefined") return;
    const shareUrl = `${window.location.origin}/photography?photo=${encodeURIComponent(
      activePhoto.id,
    )}`;

    const isTouch = window.matchMedia?.("(pointer: coarse)").matches;
    if (isTouch && typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `${activePhoto.title} — Zaú Júlio`,
          text: activePhoto.alt,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard if user cancels or share fails
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2200);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = shareUrl;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2200);
    }
  };

  const resetCenter = () => {
    resetColumnDrift();
    setCamera({ x: 760, y: 420 });
    setZoom(getDefaultZoom());
  };

  const hideNativeCursor = cursorVisible && !cursorOverControl && !activePhoto;

  return (
    <div className="relative w-full h-[calc(100vh-3.5rem)] min-h-[600px] overflow-hidden bg-[#ECEAE4] dark:bg-[#0B0B0D] select-none transition-colors duration-200">
      {/* Interactive Infinite Omnidirectional Canvas */}
      <div
        ref={containerRef}
        data-testid="infinite-photo-board"
        data-camera-x={Math.round(camera.x)}
        data-camera-y={Math.round(camera.y)}
        data-zoom={zoom.toFixed(2)}
        data-idle-drift={idleDriftActive ? "active" : "paused"}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        className={`relative w-full h-full touch-none ${
          hideNativeCursor ? "cursor-none" : isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
        style={{
          backgroundImage: "radial-gradient(rgba(148, 140, 130, 0.22) 1px, transparent 1px)",
          backgroundSize: `${Math.round(28 * zoom)}px ${Math.round(28 * zoom)}px`,
          backgroundPosition: `${Math.round(viewport.width / 2 - camera.x * zoom)}px ${Math.round(
            viewport.height / 2 - camera.y * zoom,
          )}px`,
        }}
      >
        {/* Centered World Layer — matches getVisibleInfiniteInstances coordinate space */}
        <div
          className="pointer-events-none absolute inset-0 origin-top-left will-change-transform z-10"
          style={{
            transform: `translate3d(${viewport.width / 2}px, ${viewport.height / 2}px, 0) scale(${zoom}) translate3d(${-camera.x}px, ${-camera.y}px, 0)`,
          }}
        >
          {tileLayout.columns.map((col) => {
            const colIdx = col.column;
            const colInstances = visibleByColumn[colIdx] ?? [];
            return (
              <div
                key={`drift-col-${col.column}-${col.x}`}
                data-drift-col={colIdx}
                ref={(node) => {
                  if (node) {
                    colGroupRefs.current.set(colIdx, node);
                    ensureColumnAnimation(colIdx, node);
                  } else {
                    colGroupRefs.current.delete(colIdx);
                    colAnimsRef.current.get(colIdx)?.cancel();
                    colAnimsRef.current.delete(colIdx);
                  }
                }}
                style={{
                  contain: "layout style",
                  backfaceVisibility: "hidden",
                }}
                className="pointer-events-none absolute inset-0 will-change-transform"
              >
                {colInstances.map((inst) => {
                  const photo = filteredPhotos[inst.itemIndex];
                  if (!photo) return null;
                  const isOpened = openedPhotoIds.has(photo.id);

                  return (
                    <button
                      key={inst.key}
                      type="button"
                      data-testid={`photo-tile-${photo.id}`}
                      data-polaroid={isOpened ? "true" : "false"}
                      onClick={() => openPhotoIfNotDragged(photo)}
                      aria-label={`${photo.title} — ${photo.albumName}`}
                      className={`pointer-events-auto group absolute rounded-none flex flex-col text-left focus-visible:z-30 transition-[background-color,padding,box-shadow] duration-200 ${
                        isOpened
                          ? "bg-[#F9F8F5] dark:bg-[#F3F2EE] ring-1 ring-black/[0.08] dark:ring-white/10 shadow-[0_8px_22px_rgba(0,0,0,0.16)] dark:shadow-[0_14px_30px_rgba(0,0,0,0.68)] hover:shadow-[0_16px_34px_rgba(0,0,0,0.28)] dark:hover:shadow-[0_20px_42px_rgba(0,0,0,0.85)]"
                          : "bg-[#18181B] shadow-[0_6px_18px_rgba(0,0,0,0.14)] dark:shadow-[0_10px_26px_rgba(0,0,0,0.52)] hover:shadow-[0_14px_30px_rgba(0,0,0,0.28)] dark:hover:shadow-[0_18px_38px_rgba(0,0,0,0.78)]"
                      } ${hideNativeCursor ? "cursor-none" : "cursor-pointer"}`}
                      style={{
                        transform: `translate3d(${inst.worldX}px, ${inst.worldY}px, 0)`,
                        width: `${inst.width}px`,
                        height: `${inst.height}px`,
                        paddingTop: isOpened ? `${POLAROID_PAD_TOP}px` : "0px",
                        paddingLeft: isOpened ? `${POLAROID_PAD_X}px` : "0px",
                        paddingRight: isOpened ? `${POLAROID_PAD_X}px` : "0px",
                        paddingBottom: isOpened ? `${POLAROID_PAD_BOTTOM}px` : "0px",
                      }}
                    >
                      {/* Full-Quality JPG Photograph */}
                      <div
                        className={`relative flex-1 w-full overflow-hidden bg-stone-900/15 ${
                          isOpened ? "ring-1 ring-inset ring-black/[0.07]" : ""
                        }`}
                      >
                        <SmartImage
                          src={getThumbnailSrc(photo.src)}
                          alt={photo.alt}
                          fallbackTitle={photo.title}
                          loading="eager"
                          onNaturalLoad={(img) => handleImageLoaded(photo.src, img)}
                          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.025] pointer-events-none"
                        />

                        {/* Subtle hover caption scrim for unopened borderless prints */}
                        {!isOpened && (
                          <div className="pointer-events-none absolute inset-x-0 bottom-0 px-2.5 py-2 bg-gradient-to-t from-black/75 via-black/35 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-end justify-between gap-2">
                            <span className="font-serif text-[11px] text-white/95 truncate">
                              {photo.title}
                            </span>
                            {photo.date && (
                              <span className="font-mono text-[9px] text-white/70 tabular-nums shrink-0">
                                {photo.date.slice(0, 4)}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Discreet Polaroid Bottom Chin Caption (Shown Only Once Photo Has Been Opened) */}
                      {isOpened && (
                        <div className="absolute inset-x-0 bottom-0 h-[22px] px-2 flex items-center justify-between gap-2 pointer-events-none">
                          <span className="font-serif text-[10px] text-[#2D2C2A]/80 group-hover:text-[#141414] truncate transition-colors">
                            {photo.title}
                          </span>
                          {photo.date && (
                            <span className="font-mono text-[9px] text-[#57544F]/70 tabular-nums shrink-0">
                              {photo.date.slice(0, 4)}
                            </span>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Custom Viewfinder Reticle Cursor (Desktop Pointer — zero React re-renders on move) */}
        {hideNativeCursor && (
          <div
            ref={(node) => {
              cursorRef.current = node;
              if (node && lastPointerRef.current) {
                node.style.transform = `translate3d(${lastPointerRef.current.x}px, ${lastPointerRef.current.y}px, 0)`;
              }
            }}
            data-testid="photo-custom-cursor"
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 z-40 will-change-transform"
            style={{
              transform: "translate3d(-100px, -100px, 0)",
            }}
          >
            <div
              className="relative -translate-x-1/2 -translate-y-1/2 flex items-center justify-center transition-all duration-150 ease-out"
              style={{
                width: isDragging ? 46 : 32,
                height: isDragging ? 46 : 32,
              }}
            >
              <svg
                viewBox="0 0 40 40"
                className="w-full h-full drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)]"
                fill="none"
              >
                <path
                  d="M3 12V3H12M28 3H37V12M37 28V37H28M12 37H3V28"
                  stroke={isDragging ? "#C60000" : "#FFFFFF"}
                  strokeWidth={isDragging ? 2 : 1.5}
                  strokeLinecap="square"
                />
                <circle cx="20" cy="20" r={isDragging ? 3 : 2} fill="#C60000" />
                {isDragging && (
                  <circle
                    cx="20"
                    cy="20"
                    r="11"
                    stroke="rgba(255,255,255,0.7)"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                )}
              </svg>
            </div>
          </div>
        )}
      </div>

      {/* Bottom-Left Infinite Board Badge + Upward Searchable Album & Photo Explorer */}
      <div
        ref={menuRef}
        data-board-control="true"
        data-testid="photo-board-dock"
        className="absolute bottom-4 left-3 sm:left-4 z-30 flex flex-col items-start max-w-[calc(100vw-1.5rem)]"
      >
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              data-testid="photo-explorer-dropdown"
              initial={{ opacity: 0, y: 10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="mb-2 w-[330px] sm:w-[390px] max-w-[calc(100vw-2rem)] rounded-2xl bg-[#FFFFFF]/98 dark:bg-[#141416]/98 backdrop-blur-xl border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden origin-bottom-left"
            >
              {/* Search Bar */}
              <div className="p-3 border-b border-stone-200 dark:border-stone-800">
                <div className="relative">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    data-testid="photo-explorer-search"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t(($) => $.photography.searchPlaceholder)}
                    className="w-full pl-9 pr-8 py-2 text-sm bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg text-[#141414] dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:border-[#C60000]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label={t(($) => $.articles.clearSearch)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-[#141414] dark:hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Scrollable Albums & Photographs Results */}
              <div className="max-h-[54vh] overflow-y-auto p-3 space-y-4">
                {/* Albums Section */}
                <div>
                  <div className="flex items-center gap-1.5 px-2 mb-1.5 text-[11px] font-mono text-stone-500 dark:text-stone-400">
                    <FolderOpen className="w-3.5 h-3.5 text-[#C60000]" />
                    <span>{t(($) => $.photography.albumsHeading)}</span>
                  </div>

                  <div className="space-y-1">
                    {!searchQuery.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedAlbumId("all");
                          setMenuOpen(false);
                        }}
                        className={`w-full px-3 py-2 rounded-lg text-left text-xs font-medium flex items-center justify-between transition-colors cursor-pointer ${
                          selectedAlbumId === "all"
                            ? "bg-[#C60000] text-white"
                            : "text-[#141414] dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800/80"
                        }`}
                      >
                        <span>{t(($) => $.photography.allAlbums)}</span>
                        <span className="font-mono text-[11px] opacity-80 tabular-nums">
                          {allPhotos.length}
                        </span>
                      </button>
                    )}

                    {searchResults.matchedAlbums.map((album) => {
                      const active = selectedAlbumId === album.id;
                      return (
                        <button
                          key={album.id}
                          type="button"
                          onClick={() => {
                            setSelectedAlbumId(album.id);
                            setMenuOpen(false);
                          }}
                          className={`w-full px-3 py-2 rounded-lg text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            active
                              ? "bg-[#C60000] text-white"
                              : "text-[#141414] dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800/80"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-medium truncate">{album.name}</p>
                            <p
                              className={`text-[11px] truncate ${
                                active ? "text-white/80" : "text-stone-500 dark:text-stone-400"
                              }`}
                            >
                              {album.location}
                            </p>
                          </div>
                          <span className="font-mono text-[11px] opacity-80 tabular-nums shrink-0">
                            {album.photos.length}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Photographs Section */}
                <div>
                  <div className="flex items-center gap-1.5 px-2 mb-1.5 text-[11px] font-mono text-stone-500 dark:text-stone-400">
                    <ImageIcon className="w-3.5 h-3.5 text-[#C60000]" />
                    <span>{t(($) => $.photography.photosHeading)}</span>
                  </div>

                  {searchResults.matchedPhotos.length === 0 ? (
                    <p className="px-3 py-4 text-xs text-stone-500 dark:text-stone-400 text-center">
                      {t(($) => $.photography.noResults)}
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {searchResults.matchedPhotos.map((photo) => (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            selectActivePhoto(photo);
                          }}
                          className="w-full p-2 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800/80 flex items-center gap-3 text-left transition-colors cursor-pointer group"
                        >
                          <div className="w-11 h-11 overflow-hidden bg-stone-200 dark:bg-stone-900 shrink-0 border border-stone-200 dark:border-stone-800">
                            <SmartImage
                              src={getThumbnailSrc(photo.src)}
                              alt={photo.alt}
                              fallbackTitle={photo.title}
                              loading="lazy"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-[#141414] dark:text-stone-100 group-hover:text-[#A30000] dark:group-hover:text-[#F87171] truncate transition-colors">
                              {photo.title}
                            </p>
                            <p className="text-[11px] font-mono text-stone-500 dark:text-stone-400 truncate mt-0.5">
                              {photo.albumName}
                              {photo.date ? ` · ${formatDateShort(photo.date, locale)}` : ""}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom-Left Trigger Aligned with Bottom-Right Zoom Dock */}
        <div className="h-11 inline-flex items-center gap-1.5 sm:gap-2 px-1.5 pr-2.5 sm:pr-3.5 rounded-xl bg-[#FFFFFF]/95 dark:bg-[#141416]/95 backdrop-blur-md border border-stone-200 dark:border-stone-800 shadow-lg">
          <button
            type="button"
            data-testid="photo-menu-toggle"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label={
              menuOpen
                ? t(($) => $.photography.closeExplorer)
                : t(($) => $.photography.openExplorer)
            }
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
              menuOpen
                ? "bg-[#C60000] text-white"
                : "bg-[#141414] dark:bg-stone-800 text-white hover:bg-[#A30000] dark:hover:bg-[#C60000]"
            }`}
          >
            {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="text-left cursor-pointer leading-none min-w-0"
          >
            <h1 className="font-serif text-xs sm:text-[13px] font-semibold text-[#141414] dark:text-stone-100 leading-tight whitespace-nowrap">
              {t(($) => $.photography.boardTitle)}
            </h1>
            <p className="text-[10px] font-mono text-stone-500 dark:text-stone-400 tabular-nums leading-tight mt-0.5 max-w-[104px] sm:max-w-[200px] truncate">
              {activeAlbum ? activeAlbum.name : t(($) => $.photography.allAlbums)} (
              {filteredPhotos.length})
            </p>
          </button>
        </div>
      </div>

      {/* Bottom-Right Zoom Controls Dock */}
      <div
        data-board-control="true"
        data-testid="photo-zoom-dock"
        className="absolute bottom-4 right-3 sm:right-4 z-20 h-11 flex items-center gap-0.5 sm:gap-1 px-1 sm:px-1.5 rounded-xl bg-[#FFFFFF]/95 dark:bg-[#141416]/95 backdrop-blur-md border border-stone-200 dark:border-stone-800 shadow-lg"
      >
        <button
          type="button"
          onClick={() => setZoom((z) => clampZoom(z - 0.15))}
          aria-label={t(($) => $.photography.zoomOut)}
          className="w-7 sm:w-8 h-8 flex items-center justify-center rounded-lg text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
        >
          <Minus className="w-3.5 sm:w-4 h-3.5 sm:h-4" />
        </button>

        <span
          data-testid="photo-zoom-label"
          className="w-9 sm:w-10 text-center text-[11px] sm:text-xs font-mono tabular-nums text-[#141414] dark:text-stone-100"
        >
          {Math.round(zoom * 100)}%
        </span>

        <button
          type="button"
          onClick={() => setZoom((z) => clampZoom(z + 0.15))}
          aria-label={t(($) => $.photography.zoomIn)}
          className="w-7 sm:w-8 h-8 flex items-center justify-center rounded-lg text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
        >
          <Plus className="w-3.5 sm:w-4 h-3.5 sm:h-4" />
        </button>

        <button
          type="button"
          onClick={resetCenter}
          aria-label={t(($) => $.photography.resetCenter)}
          className="ml-0.5 px-1.5 sm:px-2 h-8 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium text-[#141414] dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 border-l border-stone-200 dark:border-stone-800 cursor-pointer"
        >
          <Compass className="w-3.5 h-3.5 text-[#C60000]" />
          <span className="hidden sm:inline">{t(($) => $.photography.center)}</span>
        </button>
      </div>

      {/* Fullscreen Interactive Carousel & EXIF Lightbox */}
      <AnimatePresence>
        {activePhoto && (
          <motion.dialog
            open
            aria-modal="true"
            aria-label={activePhoto.title}
            data-testid="photo-carousel-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 m-0 max-w-none max-h-none w-full h-full border-0 bg-[#08080A]/95 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
            onClick={() => selectActivePhoto(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.2 }}
              className="relative max-w-6xl w-full max-h-[92vh] grid grid-cols-1 lg:grid-cols-12 bg-[#141416] border border-stone-800 rounded-2xl overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Left: Enlarged Photo Stage + Filmstrip Carousel */}
              <div className="lg:col-span-8 bg-[#0A0A0C] flex flex-col justify-between min-h-[340px] max-h-[65vh] lg:max-h-[92vh]">
                {/* Main Enlarged Slide */}
                <div className="relative flex-1 flex items-center justify-center overflow-hidden p-3 sm:p-5 min-h-[260px]">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activePhoto.id}
                      initial={{ opacity: 0, scale: 0.985 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.985 }}
                      transition={{ duration: 0.2 }}
                      className="w-full h-full flex items-center justify-center"
                    >
                      <div className="relative inline-flex items-center justify-center max-w-full max-h-[50vh] lg:max-h-[68vh] rounded-lg overflow-hidden">
                        {/* Full untouched original DSLR JPG photograph */}
                        <img
                          key={activePhoto.src}
                          src={activePhoto.src}
                          alt={activePhoto.alt}
                          loading="eager"
                          decoding="async"
                          fetchPriority="high"
                          onLoad={(e) => {
                            handleImageLoaded(activePhoto.src, e.currentTarget);
                            e.currentTarget.dataset.loaded = "true";
                            const glass = e.currentTarget.nextElementSibling as HTMLElement | null;
                            if (glass) glass.style.opacity = "0";
                          }}
                          className="max-w-full max-h-[50vh] lg:max-h-[68vh] w-auto h-auto object-contain block"
                        />
                        <span
                          aria-hidden="true"
                          className="liquid-glass-pane pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-500 ease-out"
                        >
                          <span className="liquid-glass-caustic absolute -inset-4 block" />
                          <span className="liquid-glass-wave absolute inset-y-0 -left-1/2 w-[120%] block" />
                        </span>
                      </div>
                    </motion.div>
                  </AnimatePresence>

                  {/* Slide Counter */}
                  {activePhotoIndex >= 0 && (
                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-black/75 border border-stone-800 text-[11px] font-mono text-stone-200 tabular-nums">
                      {activePhotoIndex + 1} / {carouselPhotos.length}
                    </div>
                  )}

                  {/* Carousel Prev / Next Controls */}
                  <button
                    type="button"
                    data-testid="carousel-prev"
                    onClick={() => stepLightbox(-1)}
                    aria-label={t(($) => $.photography.prevPhoto)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/75 border border-stone-700 text-white hover:bg-[#C60000] hover:border-[#C60000] transition-colors flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    data-testid="carousel-next"
                    onClick={() => stepLightbox(1)}
                    aria-label={t(($) => $.photography.nextPhoto)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/75 border border-stone-700 text-white hover:bg-[#C60000] hover:border-[#C60000] transition-colors flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>

                {/* Horizontal Thumbnail Carousel Filmstrip */}
                <div
                  ref={filmstripRef}
                  className="border-t border-stone-800/90 bg-[#0F0F11] px-3 py-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar"
                >
                  {carouselPhotos.map((item) => {
                    const isCurrent = item.id === activePhoto.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-thumb-id={item.id}
                        onClick={() => selectActivePhoto(item)}
                        aria-label={item.title}
                        aria-current={isCurrent ? "true" : undefined}
                        className={`relative w-14 h-14 overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                          isCurrent
                            ? "border-[#C60000] scale-105 opacity-100"
                            : "border-transparent opacity-50 hover:opacity-90"
                        }`}
                      >
                        <SmartImage
                          src={item.src}
                          alt={item.title}
                          darkFallback
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right: EXIF & Editorial Details */}
              <div className="lg:col-span-4 p-6 sm:p-8 flex flex-col justify-between text-stone-200 border-t lg:border-t-0 lg:border-l border-stone-800 overflow-y-auto max-h-[30vh] lg:max-h-[92vh]">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs font-mono text-[#E04F4F]">{activePhoto.albumName}</p>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <PhotoViewCounter photoId={activePhoto.id} locale={locale} />
                      <button
                        type="button"
                        data-testid="photo-share-btn"
                        onClick={handleSharePhoto}
                        aria-label={
                          copiedShare
                            ? t(($) => $.photography.linkCopied)
                            : t(($) => $.photography.sharePhoto)
                        }
                        title={
                          copiedShare
                            ? t(($) => $.photography.linkCopied)
                            : t(($) => $.photography.sharePhoto)
                        }
                        className="w-8 h-8 rounded-lg border border-stone-700 text-stone-200 hover:text-white hover:border-stone-500 hover:bg-stone-800 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        {copiedShare ? (
                          <Check className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <Share2 className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => selectActivePhoto(null)}
                        aria-label={t(($) => $.photography.closeCarousel)}
                        className="w-8 h-8 rounded-lg text-stone-400 hover:text-white hover:bg-stone-800 flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <h2 className="mt-3 font-serif text-2xl font-medium text-white leading-snug">
                    {activePhoto.title}
                  </h2>
                  <p className="mt-3 text-sm text-stone-400 leading-relaxed">{activePhoto.alt}</p>

                  <dl className="mt-7 divide-y divide-stone-800 border-t border-stone-800 text-xs">
                    {activePhoto.albumLocation && (
                      <div className="py-3 flex justify-between gap-4">
                        <dt className="text-stone-500">{t(($) => $.photography.location)}</dt>
                        <dd className="text-stone-200 text-right">{activePhoto.albumLocation}</dd>
                      </div>
                    )}
                    {activePhoto.date && (
                      <div className="py-3 flex justify-between gap-4">
                        <dt className="text-stone-500">{t(($) => $.photography.date)}</dt>
                        <dd className="text-stone-200 font-mono tabular-nums">
                          {formatDateShort(activePhoto.date, locale)}
                          {activePhoto.timeOfDay ? ` · ${activePhoto.timeOfDay}` : ""}
                        </dd>
                      </div>
                    )}
                    {activePhoto.occasion && (
                      <div className="py-3 flex justify-between gap-4">
                        <dt className="text-stone-500">{t(($) => $.photography.occasion)}</dt>
                        <dd className="text-stone-200 text-right">{activePhoto.occasion}</dd>
                      </div>
                    )}
                    {activePhoto.tags && activePhoto.tags.length > 0 && (
                      <div className="py-3 flex justify-between gap-4">
                        <dt className="text-stone-500">{t(($) => $.photography.exif)}</dt>
                        <dd className="text-stone-300 font-mono text-right">
                          {activePhoto.tags.join(" · ")}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>

                <p className="mt-6 pt-4 border-t border-stone-800 text-[11px] font-mono text-stone-500">
                  {t(($) => $.photography.carouselHint)}
                </p>
              </div>
            </motion.div>
          </motion.dialog>
        )}
      </AnimatePresence>
    </div>
  );
}
