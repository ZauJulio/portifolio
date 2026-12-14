import { useEffect, useId, useState } from "react";

import type { ThemeMode } from "@/context/ThemeContext";

import { applyEditorialMermaidTheme, getMermaidConfig } from "./mermaidTheme";

// Serialize Mermaid initialize + render calls so concurrent diagrams on the same page
// never clobber Mermaid's global theme config during initial load or theme toggles.
let renderQueue: Promise<void> = Promise.resolve();
let renderSeq = 0;

function enqueueMermaidRender<T>(task: () => Promise<T>): Promise<T> {
  const next = renderQueue.then(task, task);
  renderQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

export function useMermaidRender(code: string, theme: ThemeMode) {
  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, "");

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    let cancelled = false;

    const themedSource = applyEditorialMermaidTheme(code, theme);
    const seq = ++renderSeq;
    const renderId = `mermaid-${baseId}-${theme}-${seq}`;

    enqueueMermaidRender(async () => {
      if (cancelled) return null;
      const { default: mermaid } = await import("mermaid");
      mermaid.initialize(getMermaidConfig(theme));
      const { svg: rendered } = await mermaid.render(renderId, themedSource);
      return rendered;
    })
      .then((rendered) => {
        if (!cancelled && rendered) {
          setError(null);
          setSvg(rendered);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "mermaid render error");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [code, theme, baseId]);

  return { svg, error };
}
