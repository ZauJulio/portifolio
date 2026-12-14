import {
  isValidElement,
  type ComponentPropsWithoutRef,
  type ReactElement,
  type ReactNode,
} from "react";

import { defaultMdxComponents } from "@indago/hyper-down";

import { CodeBlock } from "./CodeBlock";
import { ImageCarousel } from "./ImageCarousel";
import { ScaffoldBox } from "./ScaffoldBox";
import { Update, UpdateLog } from "./UpdateLog";
import { ZoomableImage } from "./ZoomableImage";
import { ZoomableMermaid } from "./ZoomableMermaid";

type CodeProps = ComponentPropsWithoutRef<"code"> & { children?: ReactNode };

function isMermaid(className?: string): boolean {
  return Boolean(className?.split(/\s+/).includes("language-mermaid"));
}

function isBlockCode(className?: string, children?: ReactNode): boolean {
  if (className && /(?:language-|hljs)/.test(className)) return true;
  if (typeof children === "string" && children.includes("\n")) return true;
  return false;
}

function extractText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (node && typeof node === "object" && "props" in node) {
    return extractText((node as { props?: { children?: ReactNode } }).props?.children);
  }
  return "";
}

/**
 * Dual-theme MDX component map (light + dark).
 * Overrides `@indago/hyper-down`'s dark-only defaults so articles, reviews, and recipes
 * render with crisp, accessible typography on both warm paper light mode and charcoal dark mode.
 */
export const mdxComponents = {
  ...defaultMdxComponents,

  // Page headers in articles, reviews, and recipes already render the sole `<h1>`
  // above the cover visual. Suppress the duplicate Markdown `# Title` inside the
  // MDX body while preserving its anchor ID target for deep links.
  h1: ({ id }: ComponentPropsWithoutRef<"h1">) =>
    id ? <span id={id} aria-hidden="true" className="block scroll-mt-24" /> : null,

  h2: ({ className = "", children, ...props }: ComponentPropsWithoutRef<"h2">) => (
    <h2
      {...props}
      className={`font-serif text-2xl sm:text-[1.75rem] font-medium tracking-tight text-[#141414] dark:text-white mt-10 mb-3.5 pb-2 border-b border-stone-200 dark:border-stone-800/80 leading-snug scroll-mt-24 ${className}`}
    >
      {children}
    </h2>
  ),

  h3: ({ className = "", children, ...props }: ComponentPropsWithoutRef<"h3">) => (
    <h3
      {...props}
      className={`font-serif text-xl sm:text-[1.35rem] font-medium text-[#141414] dark:text-stone-100 mt-8 mb-3 leading-snug scroll-mt-24 ${className}`}
    >
      {children}
    </h3>
  ),

  h4: ({ className = "", children, ...props }: ComponentPropsWithoutRef<"h4">) => (
    <h4
      {...props}
      className={`font-sans text-base font-semibold text-[#141414] dark:text-stone-100 mt-6 mb-2 scroll-mt-24 ${className}`}
    >
      {children}
    </h4>
  ),

  p: ({ className = "", ...props }: ComponentPropsWithoutRef<"p">) => (
    <p
      {...props}
      className={`text-[15.5px] sm:text-base leading-[1.82] text-[#292524] dark:text-stone-300 my-4 ${className}`}
    />
  ),

  a: ({ className = "", children, ...props }: ComponentPropsWithoutRef<"a">) => (
    <a
      {...props}
      className={`text-[#A30000] dark:text-[#F87171] underline decoration-[#C60000]/40 underline-offset-4 hover:decoration-[#C60000] hover:text-[#7F0000] dark:hover:text-[#FCA5A5] transition-colors font-medium ${className}`}
    >
      {children}
    </a>
  ),

  strong: ({ className = "", ...props }: ComponentPropsWithoutRef<"strong">) => (
    <strong {...props} className={`font-semibold text-[#141414] dark:text-white ${className}`} />
  ),

  em: ({ className = "", ...props }: ComponentPropsWithoutRef<"em">) => (
    <em {...props} className={`italic text-[#292524] dark:text-stone-200 ${className}`} />
  ),

  ul: ({ className = "", ...props }: ComponentPropsWithoutRef<"ul">) => (
    <ul
      {...props}
      className={`my-4 pl-6 list-disc space-y-2 text-[15.5px] sm:text-base leading-[1.75] text-[#292524] dark:text-stone-300 marker:text-[#C60000] dark:marker:text-[#E04F4F] ${className}`}
    />
  ),

  ol: ({ className = "", ...props }: ComponentPropsWithoutRef<"ol">) => (
    <ol
      {...props}
      className={`my-4 pl-6 list-decimal space-y-2 text-[15.5px] sm:text-base leading-[1.75] text-[#292524] dark:text-stone-300 marker:font-mono marker:text-xs marker:text-[#A30000] dark:marker:text-[#E04F4F] ${className}`}
    />
  ),

  li: ({ className = "", ...props }: ComponentPropsWithoutRef<"li">) => (
    <li
      {...props}
      className={`pl-1 text-[#292524] dark:text-stone-300 [&>p]:my-1.5 ${className}`}
    />
  ),

  blockquote: ({ className = "", ...props }: ComponentPropsWithoutRef<"blockquote">) => (
    <blockquote
      {...props}
      className={`my-6 pl-5 pr-4 py-3 border-l-3 border-[#C60000] bg-[#F5F2EB] dark:bg-[#19191D] rounded-r-xl text-stone-700 dark:text-stone-300 italic [&>p]:my-1 ${className}`}
    />
  ),

  hr: ({ className = "", ...props }: ComponentPropsWithoutRef<"hr">) => (
    <hr
      {...props}
      className={`my-8 border-0 border-t border-stone-200 dark:border-stone-800 ${className}`}
    />
  ),

  table: ({ className = "", ...props }: ComponentPropsWithoutRef<"table">) => (
    <div className="my-6 w-full overflow-x-auto rounded-xl border border-stone-200 dark:border-stone-800">
      <table
        {...props}
        className={`w-full border-collapse text-left text-sm text-[#141414] dark:text-stone-200 ${className}`}
      />
    </div>
  ),

  thead: ({ className = "", ...props }: ComponentPropsWithoutRef<"thead">) => (
    <thead
      {...props}
      className={`bg-[#F4F1EA] dark:bg-[#1A1A1E] border-b border-stone-200 dark:border-stone-800 ${className}`}
    />
  ),

  th: ({ className = "", ...props }: ComponentPropsWithoutRef<"th">) => (
    <th
      {...props}
      className={`px-4 py-2.5 text-xs font-mono font-semibold uppercase tracking-wider text-stone-700 dark:text-stone-300 ${className}`}
    />
  ),

  td: ({ className = "", ...props }: ComponentPropsWithoutRef<"td">) => (
    <td
      {...props}
      className={`px-4 py-2.5 border-t border-stone-200/80 dark:border-stone-800/80 text-stone-700 dark:text-stone-300 ${className}`}
    />
  ),

  pre: ({ className = "", children, ...props }: ComponentPropsWithoutRef<"pre">) => {
    const child = isValidElement(children) ? (children as ReactElement<CodeProps>) : null;
    const codeClassName = child?.props?.className;
    const codeChildren = child?.props?.children ?? children;

    if (isMermaid(codeClassName)) {
      return (
        <div className="my-6">
          <ZoomableMermaid code={extractText(codeChildren).trim()} />
        </div>
      );
    }

    const rawCode = extractText(codeChildren).replace(/\n$/, "");

    return (
      <CodeBlock {...props} className={className} codeClassName={codeClassName} rawCode={rawCode}>
        {children}
      </CodeBlock>
    );
  },

  code({ className, children, ...rest }: CodeProps) {
    if (isMermaid(className)) {
      return <ZoomableMermaid code={extractText(children).trim()} />;
    }

    if (isBlockCode(className, children)) {
      return (
        <code className={`${className ?? ""} font-mono text-stone-100`} {...rest}>
          {children}
        </code>
      );
    }

    return (
      <code
        className={`px-1.5 py-0.5 rounded-md font-mono text-[0.86em] bg-stone-200/75 dark:bg-stone-800/90 text-[#A30000] dark:text-[#FCA5A5] border border-stone-300/60 dark:border-stone-700/60 ${className ?? ""}`}
        {...rest}
      >
        {children}
      </code>
    );
  },

  nav: ({ className = "", children, ...props }: ComponentPropsWithoutRef<"nav">) => {
    if (className.split(/\s+/).includes("article-toc")) {
      return null;
    }
    return (
      <nav {...props} className={className}>
        {children}
      </nav>
    );
  },

  img: ({ className = "", alt = "", src = "", title }: ComponentPropsWithoutRef<"img">) => {
    if (!src) return null;
    return (
      <ZoomableImage
        src={src}
        alt={alt}
        caption={title || alt}
        showCaption
        showAuthorSource
        imgClassName={className}
      />
    );
  },

  ImageCarousel,
  ScaffoldBox,
  UpdateLog,
  Update,
};
