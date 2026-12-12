import React, { useEffect, useRef, useState } from "react";

import { ZauLogo } from "@/components/icons/Logo";

interface SmartImageProps {
  src?: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  fallbackTitle?: string;
  fallbackSubtitle?: string;
  darkFallback?: boolean;
  liquidGlass?: boolean;
  loading?: "lazy" | "eager";
  onLoad?: React.ReactEventHandler<HTMLImageElement>;
  onNaturalLoad?: (img: HTMLImageElement) => void;
}

export function SmartImage({
  src,
  alt,
  className = "w-full h-full object-cover",
  style,
  fallbackTitle,
  fallbackSubtitle,
  darkFallback = false,
  liquidGlass = true,
  loading = "lazy",
  onLoad,
  onNaturalLoad,
}: SmartImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  const failed = Boolean(src && failedSrc === src);
  const isLoaded = Boolean(src && loadedSrc === src);

  useEffect(() => {
    if (!src) return;
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setLoadedSrc(src);
      onNaturalLoad?.(img);
    }
  }, [src, onNaturalLoad]);

  if (!src || failed) {
    return (
      <figure
        aria-label={alt}
        style={style}
        className={`m-0 flex flex-col items-center justify-center p-6 text-center select-none ${
          darkFallback
            ? "bg-gradient-to-br from-[#1C1B1A] via-[#141414] to-[#261617] text-stone-200"
            : "bg-gradient-to-br from-[#EFECE6] via-[#E8E4DC] to-[#DFDAD0] text-stone-800"
        } ${className}`}
      >
        <ZauLogo variant={darkFallback ? "light" : "dark"} className="w-9 h-9 opacity-60 mb-3" />
        {fallbackTitle && (
          <span className="font-serif text-sm font-medium leading-snug line-clamp-2 max-w-[18ch]">
            {fallbackTitle}
          </span>
        )}
        {fallbackSubtitle && (
          <span
            className={`mt-1 text-[11px] font-mono ${
              darkFallback ? "text-stone-400" : "text-stone-500"
            }`}
          >
            {fallbackSubtitle}
          </span>
        )}
      </figure>
    );
  }

  if (!liquidGlass) {
    return (
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={loading}
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={(e) => {
          setLoadedSrc(src);
          onLoad?.(e);
          onNaturalLoad?.(e.currentTarget);
        }}
        onError={() => setFailedSrc(src)}
        style={style}
        className={className}
      />
    );
  }

  return (
    <span
      data-liquid-glass={isLoaded ? "clear" : "loading"}
      className="relative block w-full h-full overflow-hidden"
    >
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={loading}
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={(e) => {
          setLoadedSrc(src);
          onLoad?.(e);
          onNaturalLoad?.(e.currentTarget);
        }}
        onError={() => setFailedSrc(src)}
        style={style}
        className={`${className} transition-opacity duration-500 ease-out ${
          isLoaded ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Liquid Glass Refraction Overlay — dissolves to completely transparent once loaded */}
      <span
        aria-hidden="true"
        className={`liquid-glass-pane pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-500 ease-out ${
          isLoaded ? "opacity-0" : "opacity-100"
        }`}
      >
        <span className="liquid-glass-caustic absolute -inset-4 block" />
        <span className="liquid-glass-wave absolute inset-y-0 -left-1/2 w-[120%] block" />
      </span>
    </span>
  );
}
