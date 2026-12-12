import React, { useState } from "react";

import { ZauLogo } from "./Logo";

interface SmartImageProps {
  src?: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  fallbackTitle?: string;
  fallbackSubtitle?: string;
  darkFallback?: boolean;
  loading?: "lazy" | "eager";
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
}: SmartImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = Boolean(src && failedSrc === src);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        style={style}
        className={`flex flex-col items-center justify-center p-6 text-center select-none ${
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
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
      style={style}
      className={className}
    />
  );
}
