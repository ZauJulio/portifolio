import { useEffect, useState } from "react";

/**
 * Computes a natural mechanical typewriter cadence in milliseconds.
 * Adds a deliberate editorial beat on em-dashes and commas while keeping
 * overall reveal snappy (~2.4s–2.8s for a 65-character headline).
 */
export function getTypewriterDelay(char: string): number {
  if (char === "—" || char === "–") return 230;
  if (char === "," || char === ";") return 120;
  if (char === ".") return 140;
  if (char === " ") return 22;
  return 34;
}

interface TypewriterHeadingProps {
  text: string;
  className?: string;
}

export function TypewriterHeading({ text, className = "" }: TypewriterHeadingProps) {
  const prefersReduced =
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

  const [typingState, setTypingState] = useState<{ text: string; count: number }>(() => ({
    text,
    count: prefersReduced ? text.length : 0,
  }));

  useEffect(() => {
    if (prefersReduced) return;

    let cancelled = false;
    let timerId: number | undefined;
    let index = 0;

    const tick = () => {
      if (cancelled) return;
      index += 1;
      setTypingState({ text, count: index });
      if (index < text.length) {
        const delay = getTypewriterDelay(text[index - 1] || "");
        timerId = window.setTimeout(tick, delay);
      }
    };

    // Short initial breath before first keystroke
    timerId = window.setTimeout(tick, 140);

    return () => {
      cancelled = true;
      if (timerId !== undefined) window.clearTimeout(timerId);
    };
  }, [text, prefersReduced]);

  const visibleCount = prefersReduced
    ? text.length
    : typingState.text === text
      ? typingState.count
      : 0;
  const isTyping = visibleCount < text.length;
  const typedText = text.slice(0, visibleCount);

  return (
    <h1 className={`relative ${className}`} data-testid="hero-typewriter-heading">
      {/* Full text for screen readers & immediate semantic accessibility */}
      <span className="sr-only">{text}</span>

      {/* Invisible layout-reserving ghost prevents any vertical CLS while typing */}
      <span aria-hidden="true" className="invisible select-none block">
        {text}
      </span>

      {/* Active typewriter layer */}
      <span
        aria-hidden="true"
        className="absolute inset-0 block"
        data-typing={isTyping ? "true" : "false"}
      >
        <span>{typedText}</span>
        <span
          className={`inline-block align-[-0.08em] ml-[2px] w-[2.5px] h-[0.88em] bg-[#C60000] dark:bg-[#E04F4F] ${
            isTyping ? "opacity-100" : "animate-caret-blink"
          }`}
        />
      </span>
    </h1>
  );
}
