import React, { useEffect, useRef } from "react";

import { annotate } from "rough-notation";

export type HandwrittenInkType =
  | "underline"
  | "box"
  | "circle"
  | "highlight"
  | "strike-through"
  | "crossed-off"
  | "bracket";

interface HandwrittenInkProps {
  children: React.ReactNode;
  type?: HandwrittenInkType;
  color?: string;
  strokeWidth?: number;
  padding?: number;
  iterations?: number;
  show?: boolean;
  animationDuration?: number;
  multiline?: boolean;
  repositionKey?: string | number | boolean;
  repositionDelayMs?: number;
  className?: string;
}

/**
 * Hand-drawn SVG ink annotation powered by `rough-notation`.
 * Automatically cleans up its SVG overlay on unmount and respects reduced-motion preferences.
 */
export function HandwrittenInk({
  children,
  type = "underline",
  color = "#C60000",
  strokeWidth = 2,
  padding = 2,
  iterations = 2,
  show = true,
  animationDuration = 420,
  multiline = true,
  repositionKey,
  repositionDelayMs = 0,
  className = "",
}: HandwrittenInkProps) {
  const spanRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = spanRef.current;
    if (!el || !show) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let annotation: ReturnType<typeof annotate> | null = null;
    const mountAnnotation = () => {
      if (!spanRef.current) return;
      annotation = annotate(spanRef.current, {
        type,
        color,
        strokeWidth,
        padding,
        iterations,
        multiline,
        animate: !prefersReducedMotion,
        animationDuration: prefersReducedMotion ? 0 : animationDuration,
      });
      annotation.show();
    };

    const delay = repositionDelayMs > 0 ? repositionDelayMs : 0;
    const timer = delay > 0 ? window.setTimeout(mountAnnotation, delay) : null;
    if (delay === 0) {
      mountAnnotation();
    }

    return () => {
      if (timer !== null) {
        window.clearTimeout(timer);
      }
      annotation?.remove();
    };
  }, [
    type,
    color,
    strokeWidth,
    padding,
    iterations,
    show,
    animationDuration,
    multiline,
    repositionKey,
    repositionDelayMs,
  ]);

  return (
    <span ref={spanRef} className={`inline ${className}`}>
      {children}
    </span>
  );
}

interface HandwrittenRevealProps {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  className?: string;
}

/**
 * Progressive left-to-right CSS pen-stroke handwriting reveal.
 * Runs cleanly on native CSS keyframes with zero JS rAF overhead and honors prefers-reduced-motion.
 */
export function HandwrittenReveal({
  children,
  delay = 0,
  duration = 0.58,
  className = "",
}: HandwrittenRevealProps) {
  return (
    <span
      className={`inline-block animate-handwriting-reveal ${className}`}
      style={
        {
          "--write-delay": `${delay}s`,
          "--write-duration": `${duration}s`,
        } as React.CSSProperties
      }
    >
      {children}
    </span>
  );
}
