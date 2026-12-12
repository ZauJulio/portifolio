export type ComandaStatus = "aguardando" | "em-preparo" | "pronto";
export type MealStation = "savory" | "sweet";

export function normalizeMealStation(mealType?: string): MealStation {
  const normalized = (mealType || "").trim().toLowerCase();
  if (
    normalized === "doce" ||
    normalized === "sweet" ||
    normalized === "pastry" ||
    normalized === "sobremesa" ||
    normalized === "dessert"
  ) {
    return "sweet";
  }
  return "savory";
}

export function getExperienceYears(
  startYear = 2017,
  currentYear = new Date().getFullYear(),
): number {
  return Math.max(1, currentYear - startYear);
}

export function nextComandaStatus(status: ComandaStatus): ComandaStatus {
  if (status === "aguardando") return "em-preparo";
  if (status === "em-preparo") return "pronto";
  return "aguardando";
}

export function formatComandaNumber(index: number): string {
  return `#${String(index + 1).padStart(3, "0")}`;
}

/**
 * Scales numeric quantities inside an ingredient line (e.g. "500ml de leite",
 * "2 ovos", "1/2 colher de sal", "1,5 xícara") when the user adjusts servings.
 */
export function scaleIngredientLine(line: string, factor: number): string {
  if (factor === 1 || !Number.isFinite(factor) || factor <= 0) return line;

  return line.replace(
    /^(\s*)(\d+\s*\/\s*\d+|\d+(?:[.,]\d+)?)/,
    (_match, leading: string, qtyStr: string) => {
      let base = 0;
      if (qtyStr.includes("/")) {
        const [num, den] = qtyStr.split("/").map((n) => parseFloat(n.trim()));
        if (!den) return `${leading}${qtyStr}`;
        base = num / den;
      } else {
        base = parseFloat(qtyStr.replace(",", "."));
      }
      if (!Number.isFinite(base)) return `${leading}${qtyStr}`;
      const scaled = base * factor;
      const formatted =
        Math.abs(scaled - Math.round(scaled)) < 0.05
          ? String(Math.round(scaled))
          : scaled.toFixed(1).replace(/\.0$/, "").replace(".", ",");
      return `${leading}${formatted}`;
    },
  );
}

export interface ParsedRecipeSections {
  intro: string;
  ingredientGroups: { title: string; items: string[] }[];
  steps: { title: string; items: string[] }[];
  tips: string[];
}

export function parseRecipeMarkdown(body: string): ParsedRecipeSections {
  const lines = body.split(/\r?\n/);
  const introLines: string[] = [];
  const ingredientGroups: { title: string; items: string[] }[] = [];
  const steps: { title: string; items: string[] }[] = [];
  const tips: string[] = [];

  let mode: "intro" | "ingredients" | "steps" | "tips" = "intro";
  let currentGroup = "";

  const pushIngredient = (text: string) => {
    const title = currentGroup || "Ingredientes";
    let group = ingredientGroups.find((g) => g.title === title);
    if (!group) {
      group = { title, items: [] };
      ingredientGroups.push(group);
    }
    group.items.push(text);
  };

  const pushStep = (text: string) => {
    const title = currentGroup || "Modo de Preparo";
    let group = steps.find((g) => g.title === title);
    if (!group) {
      group = { title, items: [] };
      steps.push(group);
    }
    group.items.push(text);
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("# ")) continue;

    if (line.startsWith("## ")) {
      const heading = line.replace(/^##\s+/, "").toLowerCase();
      currentGroup = "";
      if (heading.includes("ingrediente") || heading.includes("ingredient")) {
        mode = "ingredients";
      } else if (
        heading.includes("preparo") ||
        heading.includes("instru") ||
        heading.includes("passo") ||
        heading.includes("method") ||
        heading.includes("montagem")
      ) {
        mode = "steps";
      } else if (heading.includes("dica") || heading.includes("nota") || heading.includes("tip")) {
        mode = "tips";
      } else {
        mode = "steps";
        currentGroup = line.replace(/^##\s+/, "");
      }
      continue;
    }

    if (line.startsWith("### ")) {
      currentGroup = line.replace(/^###\s+/, "");
      continue;
    }

    const bulletMatch = line.match(/^[-*]\s+(.+)$/);
    const numMatch = line.match(/^\d+\.\s+(.+)$/);

    if (mode === "intro") {
      introLines.push(line);
    } else if (mode === "ingredients") {
      if (bulletMatch) pushIngredient(bulletMatch[1]);
      else if (numMatch) pushIngredient(numMatch[1]);
    } else if (mode === "steps") {
      if (numMatch) pushStep(numMatch[1]);
      else if (bulletMatch) pushStep(bulletMatch[1]);
      else if (!line.startsWith("<") && !line.startsWith("![")) pushStep(line);
    } else if (mode === "tips") {
      if (bulletMatch) tips.push(bulletMatch[1]);
      else if (numMatch) tips.push(numMatch[1]);
      else tips.push(line);
    }
  }

  return {
    intro: introLines.join(" ").trim(),
    ingredientGroups,
    steps,
    tips,
  };
}

export interface MdxImageItem {
  src: string;
  alt: string;
}

export interface MdxUpdateItem {
  date: string;
  content: string;
}

export type MarkdownBlock =
  | { type: "h2"; text: string; id: string }
  | { type: "h3"; text: string; id: string }
  | { type: "h4"; text: string; id: string }
  | { type: "paragraph"; text: string }
  | { type: "code"; lang: string; code: string }
  | { type: "mermaid"; chart: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "quote"; text: string }
  | { type: "table"; headers: string[]; rows: string[][] }
  | { type: "image"; src: string; alt: string }
  | { type: "carousel"; images: MdxImageItem[] }
  | { type: "updatelog"; items: MdxUpdateItem[] }
  | { type: "scaffold"; projectName: string }
  | { type: "hr" };

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function extractImagesFromHtml(chunk: string): MdxImageItem[] {
  const images: MdxImageItem[] = [];
  const imgRegex = /<img\b([\s\S]*?)\/?>/gi;
  let match: RegExpExecArray | null;
  while ((match = imgRegex.exec(chunk)) !== null) {
    const attrs = match[1];
    const srcMatch = attrs.match(/\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)')/i);
    const altMatch = attrs.match(/\balt\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    const src = srcMatch?.[1] || srcMatch?.[2] || "";
    const alt = altMatch?.[1] || altMatch?.[2] || "";
    if (src) {
      images.push({ src, alt });
    }
  }
  return images;
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  const cells: string[] = [];
  let current = "";
  let inCode = false;
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (ch === "`") {
      inCode = !inCode;
      current += ch;
    } else if (ch === "|" && !inCode) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function isTableSeparatorLine(line: string): boolean {
  const t = line.trim();
  if (!t.includes("|") || !t.includes("-")) return false;
  const cells = splitTableRow(t);
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function parseHeadingTextAndId(rawHeading: string): { text: string; id: string } {
  const customIdMatch = rawHeading.match(/\s*\{#([^}]+)\}\s*$/);
  const withoutCustomId = customIdMatch
    ? rawHeading.slice(0, customIdMatch.index).trim()
    : rawHeading.trim();

  // Strip custom Indago heading badge syntax like `#[start/#a855f7]` and wrapping bold markers
  const cleanText = withoutCustomId
    .replace(/\s*#\[[^\]/]+\/#[0-9a-fA-F]{3,8}\]\s*/g, " ")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

  return {
    text: cleanText,
    id: customIdMatch ? customIdMatch[1].trim() : slugifyHeading(cleanText),
  };
}

/**
 * Full MDX/Markdown block parser supporting GFM tables, Mermaid diagrams,
 * <ImageCarousel>, <UpdateLog>/<Update>, <ScaffoldBox>, multi-line <img />,
 * <p align="center"> figures, H2-H4 headings, code fences, lists, quotes,
 * while cleanly stripping embedded <nav className="article-toc"> and <br />.
 */
export function parseMarkdownBlocks(raw: string): MarkdownBlock[] {
  const lines = raw.split(/\r?\n/);
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Skip top-level H1 (rendered in hero header), MDX imports/exports, and <br />
    if (
      trimmed.startsWith("# ") ||
      trimmed.startsWith("import ") ||
      trimmed.startsWith("export ") ||
      /^<br\s*\/?>$/i.test(trimmed)
    ) {
      i++;
      continue;
    }

    // Strip embedded <nav ...>...</nav> TOC blocks (rendered cleanly in margin sidebar)
    if (/^<nav\b/i.test(trimmed)) {
      while (i < lines.length && !/<\/nav>/i.test(lines[i])) {
        i++;
      }
      i++; // consume closing </nav>
      continue;
    }

    // <ScaffoldBox projectName="..." />
    if (/^<ScaffoldBox\b/i.test(trimmed)) {
      let chunk = trimmed;
      while (i < lines.length && !chunk.includes("/>") && !chunk.includes("</ScaffoldBox>")) {
        i++;
        if (i < lines.length) chunk += " " + lines[i].trim();
      }
      const nameMatch = chunk.match(/projectName\s*=\s*(?:"([^"]+)"|'([^']+)')/);
      blocks.push({
        type: "scaffold",
        projectName: nameMatch?.[1] || nameMatch?.[2] || "my-app",
      });
      i++;
      continue;
    }

    // <ImageCarousel> ... </ImageCarousel>
    if (/^<ImageCarousel\b/i.test(trimmed)) {
      const chunkLines: string[] = [lines[i]];
      i++;
      while (i < lines.length && !/<\/ImageCarousel>/i.test(lines[i])) {
        chunkLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) {
        chunkLines.push(lines[i]);
        i++;
      }
      const images = extractImagesFromHtml(chunkLines.join("\n"));
      if (images.length === 1) {
        blocks.push({ type: "image", src: images[0].src, alt: images[0].alt });
      } else if (images.length > 1) {
        blocks.push({ type: "carousel", images });
      }
      continue;
    }

    // <UpdateLog> ... </UpdateLog>
    if (/^<UpdateLog\b/i.test(trimmed)) {
      const chunkLines: string[] = [];
      i++;
      while (i < lines.length && !/<\/UpdateLog>/i.test(lines[i])) {
        chunkLines.push(lines[i]);
        i++;
      }
      i++; // consume </UpdateLog>
      const joined = chunkLines.join("\n");
      const items: MdxUpdateItem[] = [];
      const updateRegex =
        /<Update\b[^>]*date\s*=\s*(?:"([^"]+)"|'([^']+)')[^>]*>([\s\S]*?)<\/Update>/gi;
      let m: RegExpExecArray | null;
      while ((m = updateRegex.exec(joined)) !== null) {
        const date = m[1] || m[2] || "";
        const content = m[3].replace(/\s+/g, " ").trim();
        if (date || content) {
          items.push({ date, content });
        }
      }
      if (items.length > 0) {
        blocks.push({ type: "updatelog", items });
      }
      continue;
    }

    // <p align="center"> ... <img ... /> ... </p>
    if (/^<p\b[^>]*>/i.test(trimmed)) {
      const chunkLines: string[] = [lines[i]];
      if (!/<\/p>/i.test(trimmed)) {
        i++;
        while (i < lines.length && !/<\/p>/i.test(lines[i])) {
          chunkLines.push(lines[i]);
          i++;
        }
        if (i < lines.length) chunkLines.push(lines[i]);
      }
      i++;
      const joined = chunkLines.join("\n");
      const images = extractImagesFromHtml(joined);
      if (images.length > 0) {
        for (const img of images) {
          blocks.push({ type: "image", src: img.src, alt: img.alt });
        }
      } else {
        const innerText = joined
          .replace(/^<p\b[^>]*>/i, "")
          .replace(/<\/p>$/i, "")
          .replace(/\s+/g, " ")
          .trim();
        if (innerText) {
          blocks.push({ type: "paragraph", text: innerText });
        }
      }
      continue;
    }

    // Standalone multi-line or single-line <img ... />
    if (/^<img\b/i.test(trimmed)) {
      const chunkLines: string[] = [lines[i]];
      while (!/\/>/.test(lines[i]) && i + 1 < lines.length) {
        i++;
        chunkLines.push(lines[i]);
      }
      i++;
      const images = extractImagesFromHtml(chunkLines.join("\n"));
      for (const img of images) {
        blocks.push({ type: "image", src: img.src, alt: img.alt });
      }
      continue;
    }

    // Skip any remaining unmatched standalone JSX component wrapper lines
    if (/^<\/?[A-Z][A-Za-z0-9]*(\s+[^>]*)?\/?>$/.test(trimmed)) {
      i++;
      continue;
    }

    // Fenced code block (including mermaid diagrams)
    if (trimmed.startsWith("```")) {
      const lang = trimmed.slice(3).trim().toLowerCase() || "text";
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // closing fence
      const content = codeLines.join("\n");
      if (lang === "mermaid") {
        blocks.push({ type: "mermaid", chart: content });
      } else {
        blocks.push({ type: "code", lang, code: content });
      }
      continue;
    }

    // Horizontal rule
    if (/^([-*_])\1{2,}$/.test(trimmed)) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }

    // Headings H2, H3, H4
    if (trimmed.startsWith("## ")) {
      const { text, id } = parseHeadingTextAndId(trimmed.slice(3));
      blocks.push({ type: "h2", text, id });
      i++;
      continue;
    }
    if (trimmed.startsWith("### ")) {
      const { text, id } = parseHeadingTextAndId(trimmed.slice(4));
      blocks.push({ type: "h3", text, id });
      i++;
      continue;
    }
    if (trimmed.startsWith("#### ")) {
      const { text, id } = parseHeadingTextAndId(trimmed.slice(5));
      blocks.push({ type: "h4", text, id });
      i++;
      continue;
    }

    // Markdown image: ![alt](src)
    const mdImgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)$/);
    if (mdImgMatch) {
      blocks.push({ type: "image", alt: mdImgMatch[1], src: mdImgMatch[2] });
      i++;
      continue;
    }

    // GFM Markdown Table
    if (trimmed.includes("|") && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1])) {
      const headers = splitTableRow(trimmed);
      i += 2; // skip header & separator line
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes("|") && lines[i].trim() !== "") {
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    // Blockquote
    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      blocks.push({ type: "quote", text: quoteLines.join(" ").trim() });
      continue;
    }

    // Unordered list (with multi-line continuation support)
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length) {
        const t = lines[i].trim();
        if (/^[-*+]\s+/.test(t)) {
          items.push(t.replace(/^[-*+]\s+/, ""));
          i++;
        } else if (
          t &&
          items.length > 0 &&
          /^\s{2,}/.test(lines[i]) &&
          !t.startsWith("#") &&
          !t.startsWith("```")
        ) {
          items[items.length - 1] += " " + t;
          i++;
        } else {
          break;
        }
      }
      blocks.push({ type: "list", ordered: false, items });
      continue;
    }

    // Ordered list (with multi-line continuation support)
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length) {
        const t = lines[i].trim();
        if (/^\d+\.\s+/.test(t)) {
          items.push(t.replace(/^\d+\.\s+/, ""));
          i++;
        } else if (
          t &&
          items.length > 0 &&
          /^\s{2,}/.test(lines[i]) &&
          !t.startsWith("#") &&
          !t.startsWith("```")
        ) {
          items[items.length - 1] += " " + t;
          i++;
        } else {
          break;
        }
      }
      blocks.push({ type: "list", ordered: true, items });
      continue;
    }

    // Paragraph (stop cleanly before any block-level syntax)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith("#") &&
      !lines[i].trim().startsWith("```") &&
      !lines[i].trim().startsWith(">") &&
      !/^[-*+]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !/^([-*_])\1{2,}$/.test(lines[i].trim()) &&
      !/^<(?:nav|p|img|br|ImageCarousel|UpdateLog|ScaffoldBox)\b/i.test(lines[i].trim()) &&
      !(lines[i].trim().includes("|") && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1]))
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    const text = paraLines.join(" ").trim();
    if (text) {
      blocks.push({ type: "paragraph", text });
    } else {
      // Safety net to guarantee forward progress
      i++;
    }
  }

  return blocks;
}

export interface MermaidFlowEdge {
  fromId: string;
  fromLabel: string;
  toId: string;
  toLabel: string;
  edgeLabel?: string;
}

/**
 * Extracts readable nodes & edges from Mermaid flowchart blocks so they can
 * render as crisp architectural diagrams without external runtime failures.
 */
export function parseMermaidFlow(chart: string): {
  direction: string;
  edges: MermaidFlowEdge[];
} {
  const lines = chart
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const first = lines[0] || "";
  const dirMatch = first.match(/^(?:flowchart|graph)\s+([A-Z]{2})/i);
  const direction = dirMatch ? dirMatch[1].toUpperCase() : "TD";

  const labels = new Map<string, string>();
  const registerNode = (token: string): { id: string; label: string } => {
    const clean = token.trim();
    const m = clean.match(
      /^([A-Za-z0-9_-]+)\s*(?:\["([^"]+)"\]|\["?([^\]]+)"?\]|\("([^"]+)"\)|\(([^)]+)\)|\{([^}]+)\})?$/,
    );
    if (!m) {
      const id = clean.replace(/[^A-Za-z0-9_-]/g, "") || clean;
      return { id, label: labels.get(id) || clean };
    }
    const id = m[1];
    const rawLabel = m[2] || m[3] || m[4] || m[5] || m[6];
    if (rawLabel) {
      const normalized = rawLabel
        .replace(/<br\s*\/?>/gi, " · ")
        .replace(/^"|"$/g, "")
        .trim();
      labels.set(id, normalized);
    }
    return { id, label: labels.get(id) || id };
  };

  // First pass: capture standalone node declarations
  for (const line of lines.slice(1)) {
    if (!line.includes("-->") && !line.includes("-.->") && !line.includes("==>")) {
      if (/^[A-Za-z0-9_-]+\s*[\[\(\{]/.test(line)) {
        registerNode(line);
      }
    }
  }

  // Second pass: capture edges
  const edges: MermaidFlowEdge[] = [];
  for (const line of lines.slice(1)) {
    const arrowMatch = line.match(/^(.+?)\s*(?:-->|-\.->|==>)(?:\|([^|]+)\|)?\s*(.+)$/);
    if (!arrowMatch) continue;
    const from = registerNode(arrowMatch[1]);
    const to = registerNode(arrowMatch[3]);
    edges.push({
      fromId: from.id,
      fromLabel: labels.get(from.id) || from.label,
      toId: to.id,
      toLabel: labels.get(to.id) || to.label,
      edgeLabel: arrowMatch[2]?.trim(),
    });
  }

  return { direction, edges };
}

export interface SearchableArticle {
  slug: string;
  title: string;
  description: string;
  tags?: string[];
  categories?: string[];
  desks?: string[];
  date: string;
}

export function filterArticles<T extends SearchableArticle>(
  articles: T[],
  query: string,
  filterKey: string | null,
): T[] {
  const q = query.trim().toLowerCase();
  return articles
    .filter((article) => {
      if (filterKey) {
        const keyLower = filterKey.toLowerCase();
        const matchesDesk = (article.desks ?? []).some((d) => d.toLowerCase() === keyLower);
        const matchesTag = (article.tags ?? []).some((t) => t.toLowerCase() === keyLower);
        if (!matchesDesk && !matchesTag) return false;
      }
      if (!q) return true;
      const haystack = [
        article.title,
        article.description,
        ...(article.tags ?? []),
        ...(article.categories ?? []),
        ...(article.desks ?? []),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    })
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
}
