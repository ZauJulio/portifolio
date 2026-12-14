import { Code2, Database, FileCode2, FileText, Terminal } from "lucide-react";

export interface CodeLanguageMeta {
  id: string;
  label: string;
}

const LANGUAGE_LABELS: Record<string, CodeLanguageMeta> = {
  ts: { id: "ts", label: "TypeScript" },
  typescript: { id: "ts", label: "TypeScript" },
  tsx: { id: "tsx", label: "TSX" },
  js: { id: "js", label: "JavaScript" },
  javascript: { id: "js", label: "JavaScript" },
  jsx: { id: "jsx", label: "JSX" },
  py: { id: "python", label: "Python" },
  python: { id: "python", label: "Python" },
  rs: { id: "rust", label: "Rust" },
  rust: { id: "rust", label: "Rust" },
  bash: { id: "bash", label: "Bash" },
  sh: { id: "bash", label: "Shell" },
  shell: { id: "bash", label: "Shell" },
  zsh: { id: "bash", label: "Zsh" },
  json: { id: "json", label: "JSON" },
  jsonc: { id: "jsonc", label: "JSONC" },
  yaml: { id: "yaml", label: "YAML" },
  yml: { id: "yaml", label: "YAML" },
  toml: { id: "toml", label: "TOML" },
  sql: { id: "sql", label: "SQL" },
  sqlite: { id: "sql", label: "SQLite" },
  html: { id: "html", label: "HTML" },
  xml: { id: "html", label: "XML" },
  css: { id: "css", label: "CSS" },
  scss: { id: "css", label: "SCSS" },
  md: { id: "markdown", label: "Markdown" },
  markdown: { id: "markdown", label: "Markdown" },
  mdx: { id: "markdown", label: "MDX" },
  text: { id: "text", label: "Plain Text" },
  txt: { id: "text", label: "Plain Text" },
  plaintext: { id: "text", label: "Plain Text" },
  diff: { id: "diff", label: "Diff" },
  c: { id: "c", label: "C" },
  cpp: { id: "cpp", label: "C++" },
  cs: { id: "csharp", label: "C#" },
  csharp: { id: "csharp", label: "C#" },
  go: { id: "go", label: "Go" },
  dockerfile: { id: "docker", label: "Dockerfile" },
  docker: { id: "docker", label: "Docker" },
};

/**
 * Extracts a normalized language identifier and display label from an MDX/hljs className.
 */
export function parseCodeLanguage(className?: string): CodeLanguageMeta {
  if (!className) return { id: "text", label: "Code" };
  const tokens = className.split(/\s+/);
  for (const token of tokens) {
    const match = /^(?:language|lang)-([a-zA-Z0-9_+#-]+)$/.exec(token);
    if (!match) continue;
    const raw = match[1].toLowerCase();
    if (LANGUAGE_LABELS[raw]) return LANGUAGE_LABELS[raw];
    return {
      id: raw,
      label: raw.length <= 3 ? raw.toUpperCase() : raw.charAt(0).toUpperCase() + raw.slice(1),
    };
  }
  return { id: "text", label: "Code" };
}

interface CodeLanguageIconProps {
  lang: string;
  className?: string;
}

export function CodeLanguageIcon({ lang, className = "w-3.5 h-3.5" }: CodeLanguageIconProps) {
  switch (lang) {
    case "ts":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <rect x="2" y="2" width="20" height="20" rx="3.5" fill="#3178C6" />
          <path
            d="M7.2 11.4h4.6v1.45H10.2v5.35H8.75v-5.35H7.2V11.4Zm6.1 4.65c.42.42 1.05.72 1.8.72.72 0 1.18-.28 1.18-.74 0-.44-.32-.66-1.26-.9l-.58-.14c-1.24-.3-1.95-.93-1.95-1.96 0-1.22 1.02-2.06 2.53-2.06 1.03 0 1.82.32 2.4.88l-.84 1.08c-.44-.36-.97-.58-1.56-.58-.63 0-1.05.26-1.05.68 0 .42.3.64 1.12.84l.62.15c1.38.32 2.09.96 2.09 2.04 0 1.28-1.02 2.17-2.7 2.17-1.15 0-2.1-.38-2.72-1.04l.92-1.14Z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case "tsx":
    case "jsx":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <circle cx="12" cy="12" r="2.1" fill="#38BDF8" />
          <ellipse cx="12" cy="12" rx="9.2" ry="3.7" stroke="#38BDF8" strokeWidth="1.5" />
          <ellipse
            cx="12"
            cy="12"
            rx="9.2"
            ry="3.7"
            stroke="#38BDF8"
            strokeWidth="1.5"
            transform="rotate(60 12 12)"
          />
          <ellipse
            cx="12"
            cy="12"
            rx="9.2"
            ry="3.7"
            stroke="#38BDF8"
            strokeWidth="1.5"
            transform="rotate(120 12 12)"
          />
        </svg>
      );

    case "js":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <rect x="2" y="2" width="20" height="20" rx="3.5" fill="#F7DF1E" />
          <path
            d="M11.6 11.2v5.15c0 1.56-.88 2.34-2.34 2.34-.87 0-1.52-.28-2-.78l.9-1.1c.3.3.63.48 1.05.48.55 0 .88-.32.88-1.02V11.2h1.51Zm2.3 5.02c.44.48 1.12.8 1.92.8.74 0 1.2-.3 1.2-.78 0-.46-.32-.7-1.28-.94l-.56-.14c-1.26-.3-1.96-.96-1.96-2 0-1.22 1.02-2.08 2.54-2.08 1.04 0 1.84.32 2.42.88l-.84 1.1c-.44-.36-.98-.58-1.58-.58-.62 0-1.04.26-1.04.68 0 .42.3.64 1.12.84l.62.16c1.38.32 2.08.96 2.08 2.04 0 1.3-1.04 2.2-2.72 2.2-1.18 0-2.14-.4-2.76-1.06l.84-1.12Z"
            fill="#141414"
          />
        </svg>
      );

    case "python":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <path
            d="M11.9 3C7.9 3 8.2 4.7 8.2 4.7v2.4h3.9v.75H6.6S4 7.55 4 11.55s2.25 3.85 2.25 3.85H7.8v-1.95s-.08-2.25 2.2-2.25h3.8s2.15.03 2.15-2.08V5.15S16.28 3 11.9 3Zm-2.1 1.25a.75.75 0 1 1 0 1.5.75.75 0 0 1 0-1.5Z"
            fill="#4B8BBE"
          />
          <path
            d="M12.1 21c4 0 3.7-1.7 3.7-1.7v-2.4h-3.9v-.75h5.5s2.6.3 2.6-3.7-2.25-3.85-2.25-3.85H16.2v1.95s.08 2.25-2.2 2.25h-3.8s-2.15-.03-2.15 2.08v3.97S7.72 21 12.1 21Zm2.1-1.25a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5Z"
            fill="#FFD43B"
          />
        </svg>
      );

    case "rust":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <circle
            cx="12"
            cy="12"
            r="8.2"
            stroke="#E39B73"
            strokeWidth="1.8"
            strokeDasharray="2.5 1.9"
          />
          <circle cx="12" cy="12" r="5.6" stroke="#E39B73" strokeWidth="1.4" />
          <path
            d="M9.6 15.2V8.8h3.1c1.35 0 2.15.72 2.15 1.82 0 .82-.48 1.44-1.26 1.68l1.45 2.9h-1.56l-1.28-2.66h-1.22v2.66H9.6Zm1.38-3.8h1.58c.58 0 .92-.3.92-.78 0-.48-.34-.76-.92-.76h-1.58v1.54Z"
            fill="#E39B73"
          />
        </svg>
      );

    case "bash":
      return <Terminal className={`${className} text-emerald-400`} aria-hidden="true" />;

    case "json":
    case "jsonc":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <path
            d="M8.5 4.5C6.8 4.5 6 5.4 6 7v2.6c0 1.2-.55 1.9-1.8 2.4 1.25.5 1.8 1.2 1.8 2.4V17c0 1.6.8 2.5 2.5 2.5M15.5 4.5c1.7 0 2.5.9 2.5 2.5v2.6c0 1.2.55 1.9 1.8 2.4-1.25.5-1.8 1.2-1.8 2.4V17c0 1.6-.8 2.5-2.5 2.5"
            stroke="#FBBF24"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="10.2" cy="12" r="1.1" fill="#FBBF24" />
          <circle cx="13.8" cy="12" r="1.1" fill="#FBBF24" />
        </svg>
      );

    case "yaml":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <path d="M5 7h5M5 12h14M9 17h10" stroke="#FB7185" strokeWidth="2" strokeLinecap="round" />
          <circle cx="14" cy="7" r="1.5" fill="#FB7185" />
          <circle cx="5.5" cy="17" r="1.5" fill="#FB7185" />
        </svg>
      );

    case "toml":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <path
            d="M7 5H4.5v14H7M17 5h2.5v14H17"
            stroke="#A8A29E"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M9 8.5h6M12 8.5v7.5" stroke="#E04F4F" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case "sql":
      return <Database className={`${className} text-sky-400`} aria-hidden="true" />;

    case "html":
      return <Code2 className={`${className} text-orange-400`} aria-hidden="true" />;

    case "css":
      return <FileCode2 className={`${className} text-sky-400`} aria-hidden="true" />;

    case "markdown":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <rect x="2.5" y="5" width="19" height="14" rx="2.5" stroke="#D6D3D1" strokeWidth="1.6" />
          <path
            d="M6 15V9l2.4 3L10.8 9v6M15.8 9v5.5m0 0-2-2m2 2 2-2"
            stroke="#D6D3D1"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "text":
      return <FileText className={`${className} text-stone-400`} aria-hidden="true" />;

    default:
      return <Code2 className={`${className} text-stone-400`} aria-hidden="true" />;
  }
}
