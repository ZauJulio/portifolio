import { useCallback, useEffect, useRef, useState, type ComponentPropsWithoutRef } from "react";
import { useTranslation } from "react-i18next";

import { Check, Copy } from "lucide-react";

import { CodeLanguageIcon, parseCodeLanguage } from "@/components/icons/CodeLanguageIcon";

interface CodeBlockProps extends ComponentPropsWithoutRef<"pre"> {
  codeClassName?: string;
  rawCode: string;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea copy when Clipboard API is restricted in iframes
    }
  }

  if (typeof document === "undefined") return false;
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function CodeBlock({
  codeClassName,
  rawCode,
  className = "",
  children,
  ...props
}: CodeBlockProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  const lang = parseCodeLanguage(codeClassName);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = useCallback(async () => {
    const ok = await copyTextToClipboard(rawCode);
    if (!ok) return;
    setCopied(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setCopied(false);
      timerRef.current = null;
    }, 2000);
  }, [rawCode]);

  return (
    <div
      data-testid="mdx-code-block"
      data-language={lang.id}
      className="my-6 overflow-hidden rounded-xl border border-stone-300/90 dark:border-stone-800 bg-[#121215] shadow-xs"
    >
      {/* Editorial Code Studio Header: Language Icon + Label + Copy Button */}
      <div
        data-testid="code-block-header"
        className="flex items-center justify-between gap-3 px-4 py-2.5 bg-[#19191E] border-b border-stone-800/90 select-none"
      >
        <div className="flex items-center gap-2 min-w-0">
          <CodeLanguageIcon lang={lang.id} className="w-3.5 h-3.5 shrink-0" />
          <span
            data-testid="code-block-lang"
            className="font-mono text-[11px] font-medium tracking-[0.06em] uppercase text-stone-300 truncate"
          >
            {lang.label}
          </span>
        </div>

        <button
          type="button"
          data-testid="code-block-copy"
          onClick={handleCopy}
          aria-label={copied ? t(($) => $.articles.copiedCode) : t(($) => $.articles.copyCode)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-mono transition-colors cursor-pointer shrink-0 ${
            copied
              ? "border-emerald-500/40 bg-emerald-500/12 text-emerald-300"
              : "border-stone-700/80 bg-stone-800/60 text-stone-300 hover:bg-stone-700/80 hover:text-white hover:border-stone-600"
          }`}
        >
          {copied ? (
            <>
              <Check className="w-3 h-3" aria-hidden="true" />
              <span>{t(($) => $.articles.copiedCode)}</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" aria-hidden="true" />
              <span>{t(($) => $.articles.copyCode)}</span>
            </>
          )}
        </button>
      </div>

      <pre
        {...props}
        className={`hd-code hd-code-scroll m-0 overflow-x-auto bg-transparent text-stone-100 px-4 py-4 sm:px-5 sm:py-4.5 text-[13px] leading-relaxed font-mono ${className}`}
      >
        {children}
      </pre>
    </div>
  );
}
