import { useEffect, useId, useState } from "react";

import { GitBranch, Maximize2, X } from "lucide-react";

import type { Locale } from "@/lib/cmsAdapter";
import { sanitizeMermaidChart } from "@/utils/codeHighlight";
import { parseMermaidFlow } from "@/utils/portfolioLogic";

import type { ThemeMode } from "./Header";

let renderQueue: Promise<void> = Promise.resolve();
let mermaidCounter = 0;

async function renderMermaidSequential(chart: string, theme: ThemeMode): Promise<string> {
  const mermaidMod = await import("mermaid");
  const mermaid = mermaidMod.default;
  const sanitized = sanitizeMermaidChart(chart, theme);
  const id = `zau-mmd-${++mermaidCounter}`;

  const isDark = theme === "dark";

  const isSequence = /^\s*sequenceDiagram\b/i.test(sanitized);

  mermaid.initialize({
    startOnLoad: false,
    securityLevel: "strict",
    theme: "base",
    fontFamily: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
    flowchart: {
      htmlLabels: true,
      curve: "basis",
      padding: 14,
      nodeSpacing: 32,
      rankSpacing: 40,
      useMaxWidth: true,
    },
    sequence: {
      actorMargin: 36,
      boxMargin: 10,
      boxTextMargin: 8,
      noteMargin: 12,
      messageMargin: 34,
      mirrorActors: false,
      useMaxWidth: false,
      wrap: true,
      width: 140,
      actorFontFamily: '"JetBrains Mono", monospace',
      actorFontSize: 12,
      messageFontFamily: '"Plus Jakarta Sans", sans-serif',
      messageFontSize: 12.5,
      noteFontFamily: '"JetBrains Mono", monospace',
      noteFontSize: 11.5,
    },
    themeVariables: isDark
      ? {
          darkMode: true,
          background: "#131317",
          primaryColor: "#1B1B21",
          primaryTextColor: "#F5F5F4",
          primaryBorderColor: "#3F3F46",
          secondaryColor: "#17171B",
          secondaryTextColor: "#E7E5E4",
          secondaryBorderColor: "#52525B",
          tertiaryColor: "#1E1A1A",
          tertiaryTextColor: "#F5F5F4",
          tertiaryBorderColor: "#C60000",
          lineColor: "#A1A1AA",
          textColor: "#E7E5E4",
          mainBkg: "#1B1B21",
          nodeBorder: "#52525B",
          clusterBkg: "#16161B",
          clusterBorder: "#3F3F46",
          edgeLabelBackground: "#131317",
          actorBkg: "#1C1C22",
          actorBorder: "#52525B",
          actorTextColor: "#F5F5F4",
          actorLineColor: "#52525B",
          signalColor: "#D6D3D1",
          signalTextColor: "#F5F5F4",
          labelBoxBkgColor: "#1B1B21",
          labelBoxBorderColor: "#C60000",
          labelTextColor: "#F5F5F4",
          loopTextColor: "#E04F4F",
          noteBkgColor: "#221819",
          noteBorderColor: "#991B1B",
          noteTextColor: "#FECACA",
          activationBkgColor: "#271517",
          activationBorderColor: "#C60000",
          fontSize: isSequence ? "12.5px" : "13px",
        }
      : {
          darkMode: false,
          background: "#F9F8F6",
          primaryColor: "#FFFFFF",
          primaryTextColor: "#141414",
          primaryBorderColor: "#A8A29E",
          secondaryColor: "#F5F3EE",
          secondaryTextColor: "#292524",
          secondaryBorderColor: "#D6D3D1",
          tertiaryColor: "#FEF2F2",
          tertiaryTextColor: "#141414",
          tertiaryBorderColor: "#C60000",
          lineColor: "#57534E",
          textColor: "#1C1917",
          mainBkg: "#FFFFFF",
          nodeBorder: "#A8A29E",
          clusterBkg: "#F1EFEA",
          clusterBorder: "#D6D3D1",
          edgeLabelBackground: "#F9F8F6",
          actorBkg: "#FFFFFF",
          actorBorder: "#78716C",
          actorTextColor: "#141414",
          actorLineColor: "#A8A29E",
          signalColor: "#292524",
          signalTextColor: "#141414",
          labelBoxBkgColor: "#FFFFFF",
          labelBoxBorderColor: "#C60000",
          labelTextColor: "#141414",
          loopTextColor: "#A30000",
          noteBkgColor: "#FEF2F2",
          noteBorderColor: "#DC2626",
          noteTextColor: "#7F1D1D",
          activationBkgColor: "#FEE2E2",
          activationBorderColor: "#C60000",
          fontSize: isSequence ? "12.5px" : "13px",
        },
  });

  const { svg } = await mermaid.render(id, sanitized);
  return svg;
}

function enqueueMermaidRender(chart: string, theme: ThemeMode): Promise<string> {
  let resolveSvg!: (val: string) => void;
  let rejectSvg!: (err: unknown) => void;
  const resultPromise = new Promise<string>((resolve, reject) => {
    resolveSvg = resolve;
    rejectSvg = reject;
  });

  renderQueue = renderQueue.then(async () => {
    try {
      const svg = await renderMermaidSequential(chart, theme);
      resolveSvg(svg);
    } catch (err) {
      rejectSvg(err);
    }
  });

  return resultPromise;
}

interface MermaidDiagramProps {
  chart: string;
  locale: Locale;
  theme?: ThemeMode;
}

export function MermaidDiagram({ chart, locale, theme }: MermaidDiagramProps) {
  const reactId = useId();
  const [resolvedTheme, setResolvedTheme] = useState<ThemeMode>(() => {
    if (theme) return theme;
    if (typeof document !== "undefined") {
      return document.documentElement.classList.contains("dark") ? "dark" : "light";
    }
    return "dark";
  });
  const [svgMarkup, setSvgMarkup] = useState<string | null>(null);
  const [hasError, setHasError] = useState(false);
  const [expanded, setExpanded] = useState(false);

  // Stay synced with <html>.dark if theme prop isn't passed explicitly
  useEffect(() => {
    if (theme) {
      setResolvedTheme(theme);
      return;
    }
    if (typeof document === "undefined") return;
    const sync = () => {
      setResolvedTheme(document.documentElement.classList.contains("dark") ? "dark" : "light");
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, [theme]);

  useEffect(() => {
    let active = true;
    setHasError(false);

    enqueueMermaidRender(chart, resolvedTheme)
      .then((svg) => {
        if (!active) return;
        setSvgMarkup(svg);
      })
      .catch(() => {
        if (!active) return;
        setHasError(true);
      });

    return () => {
      active = false;
    };
  }, [chart, resolvedTheme, reactId]);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);

  const isSequence = /^\s*sequenceDiagram\b/i.test(chart);
  const headerTitle = isSequence
    ? locale === "pt"
      ? "Diagrama de Sequência"
      : "Sequence Diagram"
    : locale === "pt"
      ? "Fluxo de Arquitetura"
      : "Architecture Flow";

  const expandLabel = locale === "pt" ? "Ampliar diagrama" : "Expand diagram";
  const closeLabel = locale === "pt" ? "Fechar visualização ampliada" : "Close expanded diagram";

  return (
    <>
      <figure
        data-testid="mdx-mermaid-diagram"
        className="my-8 rounded-xl border border-stone-200 dark:border-stone-800 bg-[#F9F8F6] dark:bg-[#131317] overflow-hidden"
      >
        <div className="px-4 py-2.5 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between gap-3 text-[11px] font-mono text-stone-500 dark:text-stone-400 bg-[#F3F1EC] dark:bg-[#17171C]">
          <div className="flex items-center gap-2">
            <GitBranch className="w-3.5 h-3.5 text-[#C60000]" />
            <span>{headerTitle}</span>
          </div>
          {svgMarkup && !hasError && (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-label={expandLabel}
              className="inline-flex items-center gap-1.5 text-stone-500 dark:text-stone-400 hover:text-[#141414] dark:hover:text-white transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{locale === "pt" ? "Ampliar" : "Expand"}</span>
            </button>
          )}
        </div>

        {svgMarkup && !hasError ? (
          <div
            className={`mermaid-svg-host ${
              isSequence ? "mermaid-svg-sequence" : "mermaid-svg-flow"
            } p-5 sm:p-6 overflow-x-auto`}
            dangerouslySetInnerHTML={{ __html: svgMarkup }}
          />
        ) : hasError ? (
          <MermaidFallback chart={chart} />
        ) : (
          <div className="p-8 flex items-center justify-center text-xs font-mono text-stone-400 dark:text-stone-500">
            {locale === "pt" ? "Renderizando diagrama..." : "Rendering diagram..."}
          </div>
        )}
      </figure>

      {expanded && svgMarkup && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={headerTitle}
          onClick={() => setExpanded(false)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-6xl max-h-[88vh] rounded-2xl border border-stone-300 dark:border-stone-700 bg-[#F9F8F6] dark:bg-[#131317] shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-5 py-3 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between text-xs font-mono text-stone-600 dark:text-stone-300">
              <div className="flex items-center gap-2">
                <GitBranch className="w-3.5 h-3.5 text-[#C60000]" />
                <span>{headerTitle}</span>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label={closeLabel}
                className="p-1.5 rounded-lg text-stone-500 hover:text-[#141414] dark:hover:text-white hover:bg-stone-200/70 dark:hover:bg-stone-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div
              className="mermaid-svg-host mermaid-svg-expanded p-6 sm:p-8 overflow-auto flex-1"
              dangerouslySetInnerHTML={{ __html: svgMarkup }}
            />
          </div>
        </div>
      )}
    </>
  );
}

function MermaidFallback({ chart }: { chart: string }) {
  const { edges } = parseMermaidFlow(chart);
  if (edges.length === 0) {
    return (
      <pre className="p-4 overflow-x-auto text-xs font-mono text-stone-600 dark:text-stone-300 leading-relaxed">
        <code>{chart}</code>
      </pre>
    );
  }
  return (
    <div className="p-4 space-y-2 text-xs font-mono text-stone-600 dark:text-stone-300">
      {edges.map((edge, idx) => (
        <div
          key={`${edge.fromId}-${edge.toId}-${idx}`}
          className="flex items-center gap-2 flex-wrap"
        >
          <span className="px-2.5 py-1 rounded bg-white dark:bg-[#1B1B20] border border-stone-300 dark:border-stone-700">
            {edge.fromLabel}
          </span>
          <span className="text-[#C60000]">→</span>
          {edge.edgeLabel && <span className="text-stone-400">{edge.edgeLabel}</span>}
          <span className="px-2.5 py-1 rounded bg-white dark:bg-[#1B1B20] border border-stone-300 dark:border-stone-700">
            {edge.toLabel}
          </span>
        </div>
      ))}
    </div>
  );
}
