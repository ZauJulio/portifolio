import { useEffect, useState, type ReactNode } from "react";

import { SmartImage } from "@/components/design/SmartImage";
import { Link } from "@/components/navigation/Link";
import { getAverageColor } from "@/utils/quantize-color";

import { AccessLinks, type AccessLink } from "./AccessLinks";
import { CoverImage } from "./CoverImage";
import { ShareButton } from "./ShareButton";

type SubjectVariant = "movie" | "game" | "book";
type SubjectStyles = { glow: string; poster: string };

interface SubjectHeaderProps {
  cover: string;
  title: string;
  meta: ReactNode;
  description?: string;
  variant: SubjectVariant;
  slugHref?: string;
  links?: AccessLink[];
  accentColor?: string;
}

const variantStyles: Record<SubjectVariant, SubjectStyles> = {
  movie: {
    glow: "bg-[rgb(var(--accent)_/_0.18)]",
    poster:
      "rounded-2xl ring-1 ring-stone-200 dark:ring-[rgb(var(--accent)_/_0.3)] shadow-lg shadow-black/15 dark:shadow-[rgb(var(--accent)_/_0.15)]",
  },
  game: {
    glow: "bg-[rgb(var(--accent)_/_0.18)]",
    poster:
      "rounded-xl ring-1 ring-stone-200 dark:ring-[rgb(var(--accent)_/_0.3)] shadow-lg shadow-black/15 dark:shadow-[rgb(var(--accent)_/_0.15)]",
  },
  book: {
    glow: "bg-[rgb(var(--accent)_/_0.18)]",
    poster:
      "rounded-md ring-1 ring-stone-200 dark:ring-[rgb(var(--accent)_/_0.3)] shadow-xl shadow-black/15 dark:shadow-[rgb(var(--accent)_/_0.15)] -rotate-1 hover:rotate-0 transition-transform duration-300",
  },
};

export function SubjectHeader({
  cover,
  title,
  meta,
  description,
  variant,
  slugHref,
  links,
  accentColor,
}: SubjectHeaderProps) {
  const styles = variantStyles[variant];
  const [fetchedAccentRGB, setFetchedAccentRGB] = useState<string>("163 0 0");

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
    <div
      className="flex flex-col sm:flex-row items-start gap-6"
      style={{ "--accent": accentRGB } as React.CSSProperties}
    >
      <div className="relative w-32 sm:w-40 shrink-0">
        <div
          aria-hidden
          className={`absolute -inset-3 rounded-full blur-2xl transition-colors duration-700 ${styles.glow}`}
        />
        <div
          className={`relative aspect-2/3 overflow-hidden transition-[box-shadow,border-color] duration-700 ${styles.poster}`}
        >
          {slugHref ? (
            <Link to={slugHref} className="block h-full w-full" aria-label={title} title={title}>
              <SmartImage
                src={cover}
                alt={title}
                className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                loading="eager"
              />
            </Link>
          ) : (
            <CoverImage src={cover} alt={title} maxHeightClass="h-full max-h-none" fill />
          )}
        </div>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-4">
          <h1 className="font-serif text-3xl md:text-4xl font-medium tracking-tight text-[#141414] dark:text-white transition-colors">
            {title}
          </h1>
          <ShareButton title={`Zau Julio | ${title}`} description={description} />
        </div>

        <div className="flex flex-wrap items-center gap-3 mt-3 text-sm text-stone-600 dark:text-stone-400 transition-colors duration-300">
          {meta}
        </div>

        {description && (
          <p className="text-stone-700 dark:text-stone-300 mt-4 max-w-2xl leading-relaxed">
            {description}
          </p>
        )}

        <AccessLinks links={links} />
      </div>
    </div>
  );
}
