import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Terminal,
} from 'lucide-react';
import {
  parseMarkdownBlocks,
  type MdxImageItem,
} from '../utils/portfolioLogic';
import { highlightCode } from '../utils/codeHighlight';
import type { Locale } from '../data/content';
import type { ThemeMode } from './Header';
import { SmartImage } from './SmartImage';
import { MermaidDiagram } from './MermaidDiagram';

/**
 * Renders inline Markdown & lightweight inline HTML cleanly without mangling
 * snake_case identifiers (e.g. `adaptive_lr` or `tauri_runtime_wry`).
 */
export function renderInlineMarkdown(text: string): React.ReactNode {
  // Normalize inline <br /> into newline breaks and preserve inline HTML links/code
  const cleaned = text.replace(/<br\s*\/?>/gi, '\n');

  const tokenRegex =
    /(`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~|\[[^\]]+\]\([^)]+\)|<a\s+[^>]*href=(?:"[^"]+"|'[^']+')[^>]*>[\s\S]*?<\/a>|<code>[\s\S]*?<\/code>|<strong>[\s\S]*?<\/strong>|<em>[\s\S]*?<\/em>|(?<![\w`])_[^_\n]+_(?![\w`])|(?<![\w`])\*[^*\n]+\*(?![\w`]))/g;

  const parts = cleaned.split(tokenRegex);

  return parts.map((part, idx) => {
    if (!part) return null;

    if (part.includes('\n') && !part.startsWith('`')) {
      const segs = part.split('\n');
      return (
        <React.Fragment key={idx}>
          {segs.map((s, si) => (
            <React.Fragment key={si}>
              {si > 0 && <br />}
              {s}
            </React.Fragment>
          ))}
        </React.Fragment>
      );
    }

    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 text-[0.86em] font-mono bg-stone-200/80 dark:bg-stone-800/90 text-[#141414] dark:text-stone-100 rounded border border-stone-300/60 dark:border-stone-700/60"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    if (part.startsWith('<code>') && part.endsWith('</code>')) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 text-[0.86em] font-mono bg-stone-200/80 dark:bg-stone-800/90 text-[#141414] dark:text-stone-100 rounded"
        >
          {part.slice(6, -7)}
        </code>
      );
    }

    if (
      (part.startsWith('**') && part.endsWith('**')) ||
      (part.startsWith('__') && part.endsWith('__'))
    ) {
      return (
        <strong key={idx} className="font-semibold text-[#141414] dark:text-stone-50">
          {renderInlineMarkdown(part.slice(2, -2))}
        </strong>
      );
    }

    if (part.startsWith('<strong>') && part.endsWith('</strong>')) {
      return (
        <strong key={idx} className="font-semibold text-[#141414] dark:text-stone-50">
          {renderInlineMarkdown(part.slice(8, -9))}
        </strong>
      );
    }

    if (part.startsWith('~~') && part.endsWith('~~')) {
      return (
        <del key={idx} className="line-through opacity-75">
          {part.slice(2, -2)}
        </del>
      );
    }

    if (part.startsWith('[') && part.includes('](') && part.endsWith(')')) {
      const splitIdx = part.indexOf('](');
      const label = part.slice(1, splitIdx);
      const href = part.slice(splitIdx + 2, -1);
      const isHash = href.startsWith('#');
      return (
        <a
          key={idx}
          href={href}
          target={isHash ? undefined : '_blank'}
          rel={isHash ? undefined : 'noopener noreferrer'}
          className="underline decoration-[#C60000]/65 underline-offset-4 hover:decoration-[#C60000] text-[#141414] dark:text-stone-100 transition-colors"
        >
          {renderInlineMarkdown(label)}
        </a>
      );
    }

    if (part.startsWith('<a ') && part.endsWith('</a>')) {
      const hrefMatch = part.match(/href=(?:"([^"]+)"|'([^']+)')/i);
      const labelMatch = part.match(/>([\s\S]*?)<\/a>$/i);
      const href = hrefMatch?.[1] || hrefMatch?.[2] || '#';
      const label = labelMatch?.[1] || href;
      const isHash = href.startsWith('#');
      return (
        <a
          key={idx}
          href={href}
          target={isHash ? undefined : '_blank'}
          rel={isHash ? undefined : 'noopener noreferrer'}
          className="underline decoration-[#C60000]/65 underline-offset-4 hover:decoration-[#C60000] text-[#141414] dark:text-stone-100 transition-colors"
        >
          {label}
        </a>
      );
    }

    if (part.startsWith('<em>') && part.endsWith('</em>')) {
      return (
        <em key={idx} className="italic">
          {renderInlineMarkdown(part.slice(4, -5))}
        </em>
      );
    }

    if (
      (part.startsWith('_') && part.endsWith('_') && part.length > 2) ||
      (part.startsWith('*') && part.endsWith('*') && part.length > 2)
    ) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }

    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function MdxImageCarousel({ images, locale }: { images: MdxImageItem[]; locale: Locale }) {
  const [index, setIndex] = useState(0);
  const current = images[index] || images[0];
  if (!current) return null;

  const step = (dir: 1 | -1) => {
    setIndex((prev) => (prev + dir + images.length) % images.length);
  };

  return (
    <figure
      data-testid="mdx-image-carousel"
      className="my-8 rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-[#121215]"
    >
      <div className="relative bg-[#0B0B0D] flex items-center justify-center min-h-[260px] max-h-[520px]">
        <SmartImage
          src={current.src}
          alt={current.alt}
          fallbackTitle={current.alt || 'Screenshot'}
          darkFallback
          className="w-full max-h-[500px] object-contain"
        />
        <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-black/75 border border-stone-700 text-[11px] font-mono text-stone-200 tabular-nums">
          {index + 1} / {images.length}
        </span>
        <button
          type="button"
          onClick={() => step(-1)}
          aria-label={locale === 'pt' ? 'Slide anterior' : 'Previous slide'}
          className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/75 border border-stone-700 text-white hover:bg-[#C60000] transition-colors flex items-center justify-center cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => step(1)}
          aria-label={locale === 'pt' ? 'Próximo slide' : 'Next slide'}
          className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/75 border border-stone-700 text-white hover:bg-[#C60000] transition-colors flex items-center justify-center cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
      <figcaption className="px-4 py-3 flex items-center justify-between gap-4 border-t border-stone-200 dark:border-stone-800 bg-[#F9F8F6] dark:bg-[#151518]">
        <span className="text-xs font-serif italic text-stone-600 dark:text-stone-400">
          {current.alt}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          {images.map((img, i) => (
            <button
              key={img.src + i}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Slide ${i + 1}`}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                i === index
                  ? 'w-5 bg-[#C60000]'
                  : 'w-2 bg-stone-400 dark:bg-stone-600 hover:bg-stone-500'
              }`}
            />
          ))}
        </div>
      </figcaption>
    </figure>
  );
}

const SCAFFOLD_TEMPLATES = [
  { id: 'vike', label: 'Vike', flag: '--vike' },
  { id: 'react-router', label: 'React Router', flag: '--react-router' },
  { id: 'tanstack', label: 'TanStack Start', flag: '--tanstack' },
  { id: 'next', label: 'Next.js', flag: '--next' },
];

const SCAFFOLD_PMS = [
  { id: 'bun', label: 'bun', cmd: (p: string, f: string) => `bun create @indago/app ${p} ${f}` },
  { id: 'npm', label: 'npm', cmd: (p: string, f: string) => `npm create @indago/app ${p} -- ${f}` },
  { id: 'pnpm', label: 'pnpm', cmd: (p: string, f: string) => `pnpm create @indago/app ${p} ${f}` },
  { id: 'yarn', label: 'yarn', cmd: (p: string, f: string) => `yarn create @indago/app ${p} ${f}` },
];

function MdxScaffoldBox({ projectName }: { projectName: string }) {
  const [tplId, setTplId] = useState(SCAFFOLD_TEMPLATES[0].id);
  const [pmId, setPmId] = useState(SCAFFOLD_PMS[0].id);
  const [copied, setCopied] = useState(false);

  const tpl = SCAFFOLD_TEMPLATES.find((t) => t.id === tplId) || SCAFFOLD_TEMPLATES[0];
  const pm = SCAFFOLD_PMS.find((p) => p.id === pmId) || SCAFFOLD_PMS[0];
  const command = pm.cmd(projectName, tpl.flag);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore if clipboard blocked
    }
  };

  return (
    <div
      data-testid="mdx-scaffold-box"
      className="my-7 rounded-xl overflow-hidden border border-stone-800 bg-[#121215] text-stone-100"
    >
      <div className="flex flex-wrap items-center gap-1 p-2 border-b border-stone-800 bg-[#17171B]">
        {SCAFFOLD_TEMPLATES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTplId(t.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              tplId === t.id
                ? 'bg-[#C60000] text-white'
                : 'text-stone-400 hover:text-white hover:bg-stone-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-1 px-2 py-1.5 border-b border-stone-800/80 bg-[#141418]">
        {SCAFFOLD_PMS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPmId(p.id)}
            className={`px-2.5 py-1 text-[11px] font-mono rounded transition-colors cursor-pointer ${
              pmId === p.id
                ? 'bg-stone-800 text-stone-100'
                : 'text-stone-500 hover:text-stone-200'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-3 px-4 py-3.5 font-mono text-xs sm:text-sm">
        <Terminal className="w-4 h-4 text-[#E04F4F] shrink-0" />
        <code className="flex-1 overflow-x-auto whitespace-nowrap text-stone-200">{command}</code>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copiar comando"
          className="p-1.5 rounded-md text-stone-400 hover:text-white hover:bg-stone-800 transition-colors cursor-pointer shrink-0"
        >
          {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}

function MdxCodeBlock({
  lang,
  code,
  locale,
}: {
  lang: string;
  code: string;
  locale: Locale;
}) {
  const [copied, setCopied] = useState(false);

  const { html, displayLabel } = useMemo(() => highlightCode(code, lang), [code, lang]);
  const lines = useMemo(() => code.split('\n'), [code]);
  const showLineNumbers = lines.length >= 3;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div
      data-testid="mdx-code-block"
      className="my-6 rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-[#121216] text-stone-100 shadow-xs"
    >
      <div className="px-4 py-2 text-[11px] font-mono text-stone-400 border-b border-stone-800/90 flex items-center justify-between bg-[#17171C]">
        <span className="tracking-wide text-stone-300">{displayLabel}</span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={locale === 'pt' ? 'Copiar código' : 'Copy code'}
          className="inline-flex items-center gap-1.5 text-stone-400 hover:text-white transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-[11px] text-emerald-400">
                {locale === 'pt' ? 'Copiado' : 'Copied'}
              </span>
            </>
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
        </button>
      </div>
      <div className="overflow-x-auto flex">
        {showLineNumbers && (
          <div
            aria-hidden="true"
            className="select-none py-4 pl-4 pr-3 text-right font-mono text-[12px] leading-6 text-stone-600 border-r border-stone-800/60 tabular-nums shrink-0"
          >
            {lines.map((_, idx) => (
              <div key={idx}>{idx + 1}</div>
            ))}
          </div>
        )}
        <pre className="p-4 flex-1 text-[13px] leading-6 font-mono text-stone-200 overflow-x-auto">
          <code
            className="hljs-editorial block"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </pre>
      </div>
    </div>
  );
}

interface MarkdownRendererProps {
  content: string;
  dropCap?: boolean;
  dark?: boolean;
  locale?: Locale;
  theme?: ThemeMode;
}

export function MarkdownRenderer({
  content,
  dropCap = false,
  dark,
  locale = 'pt',
  theme,
}: MarkdownRendererProps) {
  const blocks = parseMarkdownBlocks(content);
  let firstParagraphSeen = false;
  const forceDark = dark === true;
  const diagramTheme: ThemeMode | undefined = forceDark ? 'dark' : theme;

  return (
    <div
      data-testid="mdx-content"
      className={`space-y-5 leading-relaxed ${
        forceDark ? 'text-stone-300' : 'text-stone-700 dark:text-stone-300'
      }`}
    >
      {blocks.map((block, index) => {
        if (block.type === 'h2') {
          return (
            <h2
              key={index}
              id={block.id}
              className={`scroll-mt-24 font-serif text-2xl sm:text-[1.7rem] font-medium tracking-tight pt-7 pb-1.5 border-b ${
                forceDark
                  ? 'text-stone-100 border-stone-800'
                  : 'text-[#141414] dark:text-stone-100 border-stone-200 dark:border-stone-800'
              }`}
            >
              {renderInlineMarkdown(block.text)}
            </h2>
          );
        }

        if (block.type === 'h3') {
          return (
            <h3
              key={index}
              id={block.id}
              className={`scroll-mt-24 font-serif text-xl font-medium pt-4 ${
                forceDark ? 'text-stone-100' : 'text-[#141414] dark:text-stone-100'
              }`}
            >
              {renderInlineMarkdown(block.text)}
            </h3>
          );
        }

        if (block.type === 'h4') {
          return (
            <h4
              key={index}
              id={block.id}
              className={`scroll-mt-24 text-base font-semibold pt-2 ${
                forceDark ? 'text-stone-200' : 'text-[#141414] dark:text-stone-200'
              }`}
            >
              {renderInlineMarkdown(block.text)}
            </h4>
          );
        }

        if (block.type === 'paragraph') {
          const applyDropCap = dropCap && !firstParagraphSeen;
          firstParagraphSeen = true;
          return (
            <p
              key={index}
              className={`text-[15.5px] leading-[1.82] ${
                applyDropCap
                  ? 'first-letter:font-serif first-letter:text-5xl first-letter:font-semibold first-letter:float-left first-letter:mr-3 first-letter:leading-none first-letter:text-[#C60000] first-letter:mt-1'
                  : ''
              }`}
            >
              {renderInlineMarkdown(block.text)}
            </p>
          );
        }

        if (block.type === 'quote') {
          return (
            <blockquote
              key={index}
              className={`my-6 py-5 px-6 border-y font-serif italic text-lg sm:text-xl leading-relaxed ${
                forceDark
                  ? 'border-stone-800 text-stone-200 bg-stone-900/50'
                  : 'border-stone-300 dark:border-stone-800 text-[#141414] dark:text-stone-200 bg-stone-100/60 dark:bg-stone-900/60'
              }`}
            >
              {renderInlineMarkdown(block.text)}
            </blockquote>
          );
        }

        if (block.type === 'code') {
          return <MdxCodeBlock key={index} lang={block.lang} code={block.code} locale={locale} />;
        }

        if (block.type === 'mermaid') {
          return (
            <MermaidDiagram
              key={index}
              chart={block.chart}
              locale={locale}
              theme={diagramTheme}
            />
          );
        }

        if (block.type === 'table') {
          return (
            <div
              key={index}
              data-testid="mdx-table"
              className="my-7 overflow-x-auto rounded-xl border border-stone-200 dark:border-stone-800"
            >
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-stone-100 dark:bg-[#17171B] border-b border-stone-200 dark:border-stone-800">
                    {block.headers.map((head, hi) => (
                      <th
                        key={hi}
                        className="px-4 py-3 font-mono text-xs font-semibold text-[#141414] dark:text-stone-100 whitespace-nowrap"
                      >
                        {renderInlineMarkdown(head)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-stone-800 bg-[#FFFFFF] dark:bg-[#121215]">
                  {block.rows.map((row, ri) => (
                    <tr key={ri} className="align-top">
                      {row.map((cell, ci) => (
                        <td
                          key={ci}
                          className="px-4 py-3 text-[13.5px] leading-relaxed text-stone-700 dark:text-stone-300 tabular-nums"
                        >
                          {renderInlineMarkdown(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        if (block.type === 'image') {
          return (
            <figure
              key={index}
              className="my-7 rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-[#121215]"
            >
              <div className="bg-[#0E0E11] flex items-center justify-center p-2 sm:p-4">
                <SmartImage
                  src={block.src}
                  alt={block.alt}
                  fallbackTitle={block.alt || 'Figura'}
                  darkFallback
                  className="max-h-[460px] w-auto object-contain rounded-md"
                />
              </div>
              {block.alt && (
                <figcaption className="px-4 py-2.5 text-xs font-serif italic text-stone-500 dark:text-stone-400 border-t border-stone-200 dark:border-stone-800 bg-[#F9F8F6] dark:bg-[#151518]">
                  {block.alt}
                </figcaption>
              )}
            </figure>
          );
        }

        if (block.type === 'carousel') {
          return <MdxImageCarousel key={index} images={block.images} locale={locale} />;
        }

        if (block.type === 'updatelog') {
          return (
            <div
              key={index}
              data-testid="mdx-update-log"
              className="my-7 rounded-xl border border-stone-200 dark:border-stone-800 bg-[#F9F8F6] dark:bg-[#141418] divide-y divide-stone-200 dark:divide-stone-800 overflow-hidden"
            >
              {block.items.map((item, ui) => (
                <div
                  key={ui}
                  className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-baseline gap-1.5 sm:gap-5 text-sm"
                >
                  <span className="font-mono text-xs text-[#A30000] dark:text-[#E04F4F] tabular-nums shrink-0 sm:w-24">
                    {item.date}
                  </span>
                  <span className="text-stone-700 dark:text-stone-300 leading-relaxed">
                    {renderInlineMarkdown(item.content)}
                  </span>
                </div>
              ))}
            </div>
          );
        }

        if (block.type === 'scaffold') {
          return <MdxScaffoldBox key={index} projectName={block.projectName} />;
        }

        if (block.type === 'list') {
          const ListTag = block.ordered ? 'ol' : 'ul';
          return (
            <ListTag
              key={index}
              className={`space-y-2.5 pl-5 text-[15px] leading-relaxed ${
                block.ordered ? 'list-decimal' : 'list-disc'
              } marker:text-[#C60000]`}
            >
              {block.items.map((item, i) => (
                <li key={i}>{renderInlineMarkdown(item)}</li>
              ))}
            </ListTag>
          );
        }

        if (block.type === 'hr') {
          return (
            <hr
              key={index}
              className={
                forceDark ? 'border-stone-800 my-6' : 'border-stone-200 dark:border-stone-800 my-6'
              }
            />
          );
        }

        return null;
      })}
    </div>
  );
}
