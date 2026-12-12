export type ComandaStatus = "aguardando" | "em-preparo" | "pronto";
export type MealStation = "savory" | "sweet";

export interface ParsedRecipeSections {
  intro: string;
  ingredientGroups: { title: string; items: string[] }[];
  steps: { title: string; items: string[] }[];
  tips: string[];
}

export interface HandwritingCadence {
  baseDelay: number;
  titleDuration: number;
  metaDuration: number;
  itemDuration: number;
  itemStagger: number;
}

const HANDWRITING_PROFILES: readonly Omit<HandwritingCadence, "baseDelay">[] = [
  // Quick line-cook scrawl
  { titleDuration: 0.44, metaDuration: 0.3, itemDuration: 0.38, itemStagger: 0.1 },
  // Steady bistro pass script
  { titleDuration: 0.68, metaDuration: 0.46, itemDuration: 0.58, itemStagger: 0.16 },
  // Unhurried pastry-chef calligraphy
  { titleDuration: 0.92, metaDuration: 0.58, itemDuration: 0.78, itemStagger: 0.22 },
  // Rhythmic artisan baker's notation
  { titleDuration: 0.54, metaDuration: 0.38, itemDuration: 0.48, itemStagger: 0.13 },
];

/**
 * Computes a deterministic, visually distinct handwriting cadence per recipe ticket
 * so every comanda reveals its handwritten ink at its own natural pace.
 */
export function getRecipeHandwritingCadence(slug: string, index: number): HandwritingCadence {
  let hash = 0;
  for (let i = 0; i < slug.length; i++) {
    hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  }
  const profile = HANDWRITING_PROFILES[(hash + index) % HANDWRITING_PROFILES.length];
  return {
    baseDelay: index * 0.09,
    ...profile,
  };
}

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

const STANDALONE_HTML_TAG_RE = /^<\/?[a-zA-Z][\w-]*(?:\s+[^>]*)?\s*\/?>$/;
const ONLY_PUNCTUATION_RE = /^[\s\-_*•·>]+$/;

/**
 * Strips blockquote prefixes and stray HTML spacer tags (`<br />`, `<hr />`)
 * so empty or visual-spacer lines are never rendered as blank list items.
 */
function sanitizeRecipeItem(raw: string): string | null {
  let cleaned = raw.trim();
  if (!cleaned) return null;
  if (STANDALONE_HTML_TAG_RE.test(cleaned)) return null;

  // Strip leading Markdown blockquote prefix (`> `)
  cleaned = cleaned.replace(/^>+\s*/, "").trim();
  // Strip inline `<br />` spacers
  cleaned = cleaned.replace(/<br\s*\/?>/gi, " ").trim();

  if (!cleaned || ONLY_PUNCTUATION_RE.test(cleaned)) return null;
  return cleaned;
}

export function parseRecipeMarkdown(body: string): ParsedRecipeSections {
  const lines = body.split(/\r?\n/);
  const introLines: string[] = [];
  const ingredientGroups: { title: string; items: string[] }[] = [];
  const steps: { title: string; items: string[] }[] = [];
  const tips: string[] = [];

  let mode: "intro" | "ingredients" | "steps" | "tips" = "intro";
  let currentGroup = "";

  const pushIngredient = (rawText: string) => {
    const text = sanitizeRecipeItem(rawText);
    if (!text) return;
    const title = currentGroup || "Ingredientes";
    let group = ingredientGroups.find((g) => g.title === title);
    if (!group) {
      group = { title, items: [] };
      ingredientGroups.push(group);
    }
    group.items.push(text);
  };

  const pushStep = (rawText: string) => {
    const text = sanitizeRecipeItem(rawText);
    if (!text) return;
    const title = currentGroup || "Modo de Preparo";
    let group = steps.find((g) => g.title === title);
    if (!group) {
      group = { title, items: [] };
      steps.push(group);
    }
    group.items.push(text);
  };

  const pushTip = (rawText: string) => {
    const text = sanitizeRecipeItem(rawText);
    if (!text) return;
    tips.push(text);
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("# ") || STANDALONE_HTML_TAG_RE.test(line)) continue;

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
      const cleaned = sanitizeRecipeItem(line);
      if (cleaned) introLines.push(cleaned);
    } else if (mode === "ingredients") {
      if (bulletMatch) pushIngredient(bulletMatch[1]);
      else if (numMatch) pushIngredient(numMatch[1]);
    } else if (mode === "steps") {
      if (numMatch) pushStep(numMatch[1]);
      else if (bulletMatch) pushStep(bulletMatch[1]);
      else if (!line.startsWith("<") && !line.startsWith("![")) pushStep(line);
    } else if (mode === "tips") {
      if (bulletMatch) pushTip(bulletMatch[1]);
      else if (numMatch) pushTip(numMatch[1]);
      else pushTip(line);
    }
  }

  return {
    intro: introLines.join(" ").trim(),
    ingredientGroups: ingredientGroups.filter((g) => g.items.length > 0),
    steps: steps.filter((g) => g.items.length > 0),
    tips,
  };
}
