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
  loading = "lazy",
  onLoad,
  onNaturalLoad,
}: SmartImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const failed = Boolean(src && failedSrc === src);

  useEffect(() => {
    if (!onNaturalLoad) return;
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      onNaturalLoad(img);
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

  return (
    <img
      ref={imgRef}
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      referrerPolicy="no-referrer"
      onLoad={(e) => {
        onLoad?.(e);
        onNaturalLoad?.(e.currentTarget);
      }}
      onError={() => setFailedSrc(src)}
      style={style}
      className={className}
    />
  );
}
