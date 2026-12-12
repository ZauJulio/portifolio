import { useEffect, useState, type ReactNode } from "react";

import { StarIcon } from "lucide-react";

import { Link } from "@/components/navigation/Link";
import { getAverageColor } from "@/utils/quantize-color";

interface MediaCardProps {
  href: string;
  cover: string;
  title: string;
  statusLabel: string;
  /** Full badge color classes, e.g. `"bg-teal-500/10 text-teal-400 border-teal-500/20"` — kept
   *  as a literal string at each call site so the Tailwind scanner can still find the classes. */
  statusClassName: string;
  metaIcon: ReactNode;
  metaText: ReactNode;
  rating?: number;
  description?: string;
  /** Override the auto-detected accent color (hex, e.g. `"#a10000"`). */
  accentColor?: string;
}

// Shared listing-card shell for the games/books/movies hobby collections —
// cover image, title + status badge, meta line, rating, description.
export function MediaCard({
  href,
  cover,
  title,
  statusLabel,
  statusClassName,
  metaIcon,
  metaText,
  rating,
  description,
  accentColor,
}: MediaCardProps) {
  const [fetchedAccentRGB, setFetchedAccentRGB] = useState<string>("0 0 0");

  const explicitAccentRGB = accentColor
    ? (() => {
        const hex = accentColor.replace("#", "");
        const r = parseInt(hex.slice(0, 2), 16);
        const g = parseInt(hex.slice(2, 4), 16);
        const b = parseInt(hex.slice(4, 6), 16);
        return `${r} ${g} ${b}`;
      })()
    : null;

  useEffect(() => {
    if (typeof window === "undefined" || accentColor) return;
    let isMounted = true;

    getAverageColor(cover)
      .then((rgbStr) => isMounted && setFetchedAccentRGB(rgbStr))
      .catch(() => {});

    return () => void (isMounted = false);
  }, [cover, accentColor]);

  const accentRGB = explicitAccentRGB ?? fetchedAccentRGB;

  return (
    <Link
      to={href}
      style={{ "--accent": accentRGB } as React.CSSProperties}
      className="hobby-grid-item flex flex-col rounded-xl border border-gray-800 bg-gray-900/25 backdrop-blur-md backdrop-saturate-150 overflow-hidden group hover:border-[rgb(var(--accent)/0.5)] hover:bg-gray-900/40 transition-all duration-300 no-underline"
    >
      <div className="hobby-grid-cover shrink-0 overflow-hidden bg-gray-950 transition-[height] duration-300">
        <img
          src={cover}
          alt={title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>
      <div className="hobby-grid-body p-5 flex flex-col overflow-hidden">
        <h3 className="text-lg font-semibold text-white group-hover:text-[rgb(var(--accent))] transition-colors">
          {title}
        </h3>

        <div className="mt-1 mb-2">
          <span
            className={`inline-block text-xs px-2 py-0.5 rounded-full border ${statusClassName}`}
          >
            {statusLabel}
          </span>
        </div>

        <p className="text-xs text-gray-500 mb-2 flex items-center gap-1.5 overflow-hidden whitespace-nowrap">
          <span className="shrink-0">{metaIcon}</span>
          <span className="truncate">{metaText}</span>
        </p>

        {typeof rating === "number" && (
          <p className="text-xs text-amber-400 mb-2 flex items-center gap-1">
            <StarIcon className="size-3.5 fill-amber-400" />
            {rating.toFixed(1)}
          </p>
        )}

        {description && (
          <p className="text-sm text-gray-400 leading-relaxed line-clamp-2">{description}</p>
        )}
      </div>
    </Link>
  );
}
