import React from "react";

/**
 * Renders lightweight inline Markdown (code, bold, strikethrough, links, italic, line breaks)
 * without mangling snake_case identifiers.
 */
export function renderInlineMarkdown(text: string): React.ReactNode {
  const cleaned = text.replace(/<br\s*\/?>/gi, "\n");

  const tokenRegex =
    /(`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~|\[[^\]]+\]\([^)]+\)|<a\s+[^>]*href=(?:"[^"]+"|'[^']+')[^>]*>[\s\S]*?<\/a>|<code>[\s\S]*?<\/code>|<strong>[\s\S]*?<\/strong>|<em>[\s\S]*?<\/em>|(?<![\w`])_[^_\n]+_(?![\w`])|(?<![\w`])\*[^*\n]+\*(?![\w`]))/g;

  const parts = cleaned.split(tokenRegex);
  const nodes: React.ReactNode[] = [];
  let cursor = 0;

  for (const part of parts) {
    const startOffset = cursor;
    cursor += part.length;
    if (!part) continue;

    const tokenKey = `${startOffset}:${part.slice(0, 12)}`;

    if (part.includes("\n") && !part.startsWith("`")) {
      const segs = part.split("\n");
      let segOffset = startOffset;
      nodes.push(
        <React.Fragment key={tokenKey}>
          {segs.map((segment) => {
            const lineKey = `${segOffset}:${segment.slice(0, 10)}`;
            const isFirst = segOffset === startOffset;
            segOffset += segment.length + 1;
            return (
              <React.Fragment key={lineKey}>
                {!isFirst && <br />}
                {segment}
              </React.Fragment>
            );
          })}
        </React.Fragment>,
      );
      continue;
    }

    if (part.startsWith("`") && part.endsWith("`")) {
      nodes.push(
        <code
          key={tokenKey}
          className="px-1.5 py-0.5 text-[0.86em] font-mono bg-stone-200/80 dark:bg-stone-800/90 text-[#141414] dark:text-stone-100 rounded border border-stone-300/60 dark:border-stone-700/60"
        >
          {part.slice(1, -1)}
        </code>,
      );
      continue;
    }

    if (part.startsWith("<code>") && part.endsWith("</code>")) {
      nodes.push(
        <code
          key={tokenKey}
          className="px-1.5 py-0.5 text-[0.86em] font-mono bg-stone-200/80 dark:bg-stone-800/90 text-[#141414] dark:text-stone-100 rounded"
        >
          {part.slice(6, -7)}
        </code>,
      );
      continue;
    }

    if (
      (part.startsWith("**") && part.endsWith("**")) ||
      (part.startsWith("__") && part.endsWith("__"))
    ) {
      nodes.push(
        <strong key={tokenKey} className="font-semibold text-[#141414] dark:text-stone-50">
          {renderInlineMarkdown(part.slice(2, -2))}
        </strong>,
      );
      continue;
    }

    if (part.startsWith("<strong>") && part.endsWith("</strong>")) {
      nodes.push(
        <strong key={tokenKey} className="font-semibold text-[#141414] dark:text-stone-50">
          {renderInlineMarkdown(part.slice(8, -9))}
        </strong>,
      );
      continue;
    }

    if (part.startsWith("~~") && part.endsWith("~~")) {
      nodes.push(
        <del key={tokenKey} className="line-through opacity-75">
          {part.slice(2, -2)}
        </del>,
      );
      continue;
    }

    if (part.startsWith("[") && part.includes("](") && part.endsWith(")")) {
      const splitIdx = part.indexOf("](");
      const label = part.slice(1, splitIdx);
      const href = part.slice(splitIdx + 2, -1);
      const isHash = href.startsWith("#");
      nodes.push(
        <a
          key={tokenKey}
          href={href}
          target={isHash ? undefined : "_blank"}
          rel={isHash ? undefined : "noopener noreferrer"}
          className="underline decoration-[#C60000]/65 underline-offset-4 hover:decoration-[#C60000] text-[#141414] dark:text-stone-100 transition-colors"
        >
          {renderInlineMarkdown(label)}
        </a>,
      );
      continue;
    }

    if (part.startsWith("<a ") && part.endsWith("</a>")) {
      const hrefMatch = part.match(/href=(?:"([^"]+)"|'([^']+)')/i);
      const labelMatch = part.match(/>([\s\S]*?)<\/a>$/i);
      const href = hrefMatch?.[1] || hrefMatch?.[2] || "#";
      const label = labelMatch?.[1] || href;
      const isHash = href.startsWith("#");
      nodes.push(
        <a
          key={tokenKey}
          href={href}
          target={isHash ? undefined : "_blank"}
          rel={isHash ? undefined : "noopener noreferrer"}
          className="underline decoration-[#C60000]/65 underline-offset-4 hover:decoration-[#C60000] text-[#141414] dark:text-stone-100 transition-colors"
        >
          {label}
        </a>,
      );
      continue;
    }

    if (part.startsWith("<em>") && part.endsWith("</em>")) {
      nodes.push(
        <em key={tokenKey} className="italic">
          {renderInlineMarkdown(part.slice(4, -5))}
        </em>,
      );
      continue;
    }

    if (
      (part.startsWith("_") && part.endsWith("_") && part.length > 2) ||
      (part.startsWith("*") && part.endsWith("*") && part.length > 2)
    ) {
      nodes.push(
        <em key={tokenKey} className="italic">
          {part.slice(1, -1)}
        </em>,
      );
      continue;
    }

    nodes.push(<React.Fragment key={tokenKey}>{part}</React.Fragment>);
  }

  return nodes;
}
