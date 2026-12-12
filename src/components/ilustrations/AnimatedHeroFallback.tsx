import { ZauLogo } from "@/components/icons/Logo";

export type HeroFallbackVariant =
  | "article"
  | "recipe"
  | "game"
  | "book"
  | "movie"
  | "music"
  | "review";

interface AnimatedHeroFallbackProps {
  variant?: HeroFallbackVariant;
  title?: string;
  kicker?: string;
  compact?: boolean;
  className?: string;
}

const VARIANT_META: Record<
  HeroFallbackVariant,
  { tag: string; accentLight: string; accentDark: string; gridTone: string }
> = {
  article: {
    tag: "EDITORIAL MONOGRAPH",
    accentLight: "#A30000",
    accentDark: "#E04F4F",
    gridTone: "rgba(163,0,0,0.08)",
  },
  recipe: {
    tag: "KITCHEN ARCHIVE",
    accentLight: "#B45309",
    accentDark: "#F59E0B",
    gridTone: "rgba(180,83,9,0.08)",
  },
  game: {
    tag: "INTERACTIVE CRITIQUE · GAME",
    accentLight: "#A30000",
    accentDark: "#F87171",
    gridTone: "rgba(198,0,0,0.09)",
  },
  book: {
    tag: "READING NOTES · BOOK",
    accentLight: "#92400E",
    accentDark: "#FBBF24",
    gridTone: "rgba(146,64,14,0.08)",
  },
  movie: {
    tag: "CINEMA NOTES · SCREEN",
    accentLight: "#A30000",
    accentDark: "#E04F4F",
    gridTone: "rgba(163,0,0,0.08)",
  },
  music: {
    tag: "LISTENING NOTES · SOUND",
    accentLight: "#0F766E",
    accentDark: "#2DD4BF",
    gridTone: "rgba(15,118,110,0.08)",
  },
  review: {
    tag: "ARCHIVE CRITIQUE",
    accentLight: "#A30000",
    accentDark: "#E04F4F",
    gridTone: "rgba(163,0,0,0.08)",
  },
};

function VariantMotif({ variant }: { variant: HeroFallbackVariant }) {
  if (variant === "game") {
    return (
      <svg
        viewBox="0 0 320 180"
        fill="none"
        aria-hidden="true"
        className="w-full h-full max-w-[340px] opacity-90"
      >
        <g className="hero-fallback-orbit" style={{ transformOrigin: "160px 90px" }}>
          <circle
            cx="160"
            cy="90"
            r="68"
            stroke="currentColor"
            strokeOpacity="0.16"
            strokeDasharray="4 6"
          />
          <circle cx="228" cy="90" r="3" fill="#C60000" />
        </g>
        <g className="hero-fallback-float">
          {/* Minimalist arcade / CRT pixel frame */}
          <rect
            x="92"
            y="38"
            width="136"
            height="104"
            rx="14"
            stroke="currentColor"
            strokeOpacity="0.32"
            strokeWidth="1.5"
          />
          <rect
            x="104"
            y="50"
            width="112"
            height="68"
            rx="7"
            fill="#C60000"
            fillOpacity="0.08"
            stroke="currentColor"
            strokeOpacity="0.18"
          />
          {/* Heart / soul vector emblem */}
          <path
            d="M160 99L148.5 87.5C144.8 83.8 144.8 77.8 148.5 74.1C152.1 70.5 157.8 70.5 160 73.7C162.2 70.5 167.9 70.5 171.5 74.1C175.2 77.8 175.2 83.8 171.5 87.5L160 99Z"
            fill="#C60000"
            fillOpacity="0.88"
            className="hero-fallback-pulse"
            style={{ transformOrigin: "160px 85px" }}
          />
          {/* Minimalist D-pad & action dots */}
          <path
            d="M116 128H128M122 122V134"
            stroke="currentColor"
            strokeOpacity="0.45"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="198" cy="128" r="2.8" fill="currentColor" fillOpacity="0.45" />
          <circle cx="208" cy="128" r="2.8" fill="#C60000" />
        </g>
      </svg>
    );
  }

  if (variant === "movie") {
    return (
      <svg
        viewBox="0 0 320 180"
        fill="none"
        aria-hidden="true"
        className="w-full h-full max-w-[340px] opacity-90"
      >
        <g className="hero-fallback-orbit" style={{ transformOrigin: "160px 90px" }}>
          <circle cx="160" cy="90" r="64" stroke="currentColor" strokeOpacity="0.16" />
          <circle
            cx="160"
            cy="90"
            r="44"
            stroke="currentColor"
            strokeOpacity="0.22"
            strokeDasharray="8 6"
          />
          <circle cx="160" cy="26" r="3" fill="#C60000" />
        </g>
        <g className="hero-fallback-float">
          <rect
            x="84"
            y="46"
            width="152"
            height="88"
            rx="10"
            stroke="currentColor"
            strokeOpacity="0.32"
            strokeWidth="1.5"
          />
          <line x1="84" y1="62" x2="236" y2="62" stroke="currentColor" strokeOpacity="0.18" />
          <line x1="84" y1="118" x2="236" y2="118" stroke="currentColor" strokeOpacity="0.18" />
          <polygon points="150,76 178,90 150,104" fill="#C60000" fillOpacity="0.88" />
        </g>
      </svg>
    );
  }

  if (variant === "book") {
    return (
      <svg
        viewBox="0 0 320 180"
        fill="none"
        aria-hidden="true"
        className="w-full h-full max-w-[340px] opacity-90"
      >
        <g className="hero-fallback-orbit-reverse" style={{ transformOrigin: "160px 90px" }}>
          <circle
            cx="160"
            cy="90"
            r="66"
            stroke="currentColor"
            strokeOpacity="0.14"
            strokeDasharray="3 5"
          />
        </g>
        <g className="hero-fallback-float">
          <path
            d="M160 48C144 42 118 42 98 48V134C118 128 144 128 160 134C176 128 202 128 222 134V48C202 42 176 42 160 48Z"
            stroke="currentColor"
            strokeOpacity="0.34"
            strokeWidth="1.6"
            fill="currentColor"
            fillOpacity="0.03"
          />
          <line x1="160" y1="48" x2="160" y2="134" stroke="currentColor" strokeOpacity="0.28" />
          <path
            d="M114 68H146M114 82H142M114 96H138"
            stroke="currentColor"
            strokeOpacity="0.25"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M174 68H206M174 82H202M174 96H196"
            stroke="currentColor"
            strokeOpacity="0.25"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path d="M176 46V74L182 68L188 74V45" fill="#C60000" fillOpacity="0.85" />
        </g>
      </svg>
    );
  }

  if (variant === "music") {
    return (
      <svg
        viewBox="0 0 320 180"
        fill="none"
        aria-hidden="true"
        className="w-full h-full max-w-[340px] opacity-90"
      >
        <g className="hero-fallback-orbit" style={{ transformOrigin: "160px 90px" }}>
          <circle
            cx="160"
            cy="90"
            r="62"
            stroke="currentColor"
            strokeOpacity="0.28"
            strokeWidth="1.5"
          />
          <circle
            cx="160"
            cy="90"
            r="48"
            stroke="currentColor"
            strokeOpacity="0.16"
            strokeDasharray="10 6"
          />
          <circle cx="160" cy="90" r="34" stroke="currentColor" strokeOpacity="0.16" />
          <circle cx="160" cy="90" r="18" fill="#C60000" fillOpacity="0.85" />
          <circle cx="160" cy="90" r="4" fill="currentColor" />
        </g>
      </svg>
    );
  }

  if (variant === "recipe") {
    return (
      <svg
        viewBox="0 0 320 180"
        fill="none"
        aria-hidden="true"
        className="w-full h-full max-w-[340px] opacity-90"
      >
        <g className="hero-fallback-float">
          <circle
            cx="160"
            cy="92"
            r="56"
            stroke="currentColor"
            strokeOpacity="0.24"
            strokeWidth="1.5"
          />
          <circle
            cx="160"
            cy="92"
            r="38"
            stroke="currentColor"
            strokeOpacity="0.18"
            strokeDasharray="4 4"
          />
          <circle
            cx="160"
            cy="92"
            r="10"
            fill="#C60000"
            fillOpacity="0.78"
            className="hero-fallback-pulse"
            style={{ transformOrigin: "160px 92px" }}
          />
        </g>
      </svg>
    );
  }

  // Editorial article / generic critique motif
  return (
    <svg
      viewBox="0 0 320 180"
      fill="none"
      aria-hidden="true"
      className="w-full h-full max-w-[340px] opacity-90"
    >
      <g className="hero-fallback-orbit" style={{ transformOrigin: "160px 90px" }}>
        <circle
          cx="160"
          cy="90"
          r="66"
          stroke="currentColor"
          strokeOpacity="0.16"
          strokeDasharray="5 7"
        />
        <circle cx="226" cy="90" r="3" fill="#C60000" />
      </g>
      <g className="hero-fallback-orbit-reverse" style={{ transformOrigin: "160px 90px" }}>
        <circle cx="160" cy="90" r="46" stroke="currentColor" strokeOpacity="0.22" />
      </g>
      <g className="hero-fallback-float">
        <rect
          x="104"
          y="46"
          width="112"
          height="88"
          rx="10"
          stroke="currentColor"
          strokeOpacity="0.3"
          strokeWidth="1.4"
        />
        <line
          x1="122"
          y1="70"
          x2="198"
          y2="70"
          stroke="#C60000"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <line
          x1="122"
          y1="88"
          x2="188"
          y2="88"
          stroke="currentColor"
          strokeOpacity="0.32"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <line
          x1="122"
          y1="102"
          x2="176"
          y2="102"
          stroke="currentColor"
          strokeOpacity="0.24"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <line
          x1="122"
          y1="116"
          x2="164"
          y2="116"
          stroke="currentColor"
          strokeOpacity="0.18"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

/**
 * Animated, theme-aware editorial hero backdrop used whenever a review, article,
 * or recipe has no explicit cover photograph. Matches the site's light warm paper
 * and dark charcoal palette seamlessly.
 */
export function AnimatedHeroFallback({
  variant = "review",
  title,
  kicker,
  compact = false,
  className = "",
}: AnimatedHeroFallbackProps) {
  const meta = VARIANT_META[variant] ?? VARIANT_META.review;

  return (
    <div
      data-testid={`animated-hero-fallback-${variant}`}
      className={`relative overflow-hidden rounded-2xl border border-stone-200 dark:border-stone-800 bg-[#F3EFE7] dark:bg-[#131317] text-[#141414] dark:text-stone-100 select-none ${
        compact ? "h-44 sm:h-52" : "h-56 sm:h-68 md:h-76"
      } ${className}`}
    >
      {/* Subtle Architectural Dot Grid */}
      <div
        aria-hidden="true"
        className="hero-architectural-grid absolute inset-0 opacity-70 dark:opacity-55 pointer-events-none"
      />

      {/* Ambient Drifting Crimson & Paper Glows */}
      <div
        aria-hidden="true"
        className="hero-glow-crimson absolute -top-24 -right-20 w-80 h-80 rounded-full pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="hero-glow-ambient absolute -bottom-24 -left-16 w-72 h-72 rounded-full pointer-events-none"
      />

      {/* Horizontal editorial hairline */}
      <div
        aria-hidden="true"
        className="hero-shimmer-line absolute inset-x-0 top-0 h-px opacity-75 pointer-events-none"
      />

      <div className="relative z-10 h-full px-6 sm:px-10 py-6 flex items-center justify-between gap-6">
        <div className="max-w-lg min-w-0">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.16em] text-[#A30000] dark:text-[#F87171]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#C60000]" />
            <span>{kicker || meta.tag}</span>
          </div>

          {title && (
            <p className="mt-2.5 font-serif text-xl sm:text-2xl md:text-3xl font-medium tracking-tight text-[#141414] dark:text-white line-clamp-2 leading-snug">
              {title}
            </p>
          )}

          <div className="mt-4 inline-flex items-center gap-2 text-[11px] font-mono text-stone-500 dark:text-stone-400">
            <ZauLogo variant="dark" className="w-4 h-4 opacity-70 dark:hidden" />
            <ZauLogo variant="light" className="w-4 h-4 opacity-70 hidden dark:block" />
            <span>zaujulio.com</span>
          </div>
        </div>

        <div className="hidden sm:flex items-center justify-end w-64 md:w-80 h-full shrink-0 text-[#141414] dark:text-stone-200">
          <VariantMotif variant={variant} />
        </div>
      </div>
    </div>
  );
}
