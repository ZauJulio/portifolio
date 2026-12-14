import { useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import { useTheme } from "@/context/ThemeContext";

import { MermaidPanZoom } from "./mermaid/MermaidPanZoom";
import { useMermaidRender } from "./mermaid/use-mermaid-render";

const emptySubscribe = () => () => {};

export function ZoomableMermaid({ code }: { code: string }) {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { svg, error } = useMermaidRender(code, theme);
  const [fullscreen, setFullscreen] = useState(false);
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  if (error) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-[#1F1214] p-4 text-xs font-mono text-red-700 dark:text-red-300">
        {error}
      </div>
    );
  }

  if (!svg) {
    return (
      <div
        data-testid="mermaid-loading"
        className="flex items-center justify-center h-[22rem] sm:h-[26rem] rounded-xl border border-stone-200 dark:border-stone-800 bg-[#F6F4EF] dark:bg-[#111114] p-4 text-xs font-mono text-stone-500 dark:text-stone-400"
      >
        {t(($) => $.articles.mermaidRendering)}
      </div>
    );
  }

  return (
    <>
      <MermaidPanZoom svg={svg} onToggleFullscreen={() => setFullscreen(true)} />
      {fullscreen &&
        mounted &&
        createPortal(
          <div className="fixed inset-0 z-50 flex flex-col bg-[#F6F4EF]/95 dark:bg-[#0A0A0C]/92 p-2 backdrop-blur-md sm:p-6">
            <MermaidPanZoom svg={svg} fullscreen onToggleFullscreen={() => setFullscreen(false)} />
          </div>,
          document.body,
        )}
    </>
  );
}
