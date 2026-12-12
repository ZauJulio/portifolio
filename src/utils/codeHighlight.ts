import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import css from 'highlight.js/lib/languages/css';
import ini from 'highlight.js/lib/languages/ini';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import latex from 'highlight.js/lib/languages/latex';
import python from 'highlight.js/lib/languages/python';
import rust from 'highlight.js/lib/languages/rust';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import yaml from 'highlight.js/lib/languages/yaml';

hljs.registerLanguage('bash', bash);
hljs.registerLanguage('css', css);
hljs.registerLanguage('ini', ini);
hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('json', json);
hljs.registerLanguage('latex', latex);
hljs.registerLanguage('python', python);
hljs.registerLanguage('rust', rust);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('xml', xml);
hljs.registerLanguage('yaml', yaml);

const LANG_MAP: Record<string, string> = {
  ts: 'typescript',
  tsx: 'typescript',
  typescript: 'typescript',
  js: 'javascript',
  jsx: 'javascript',
  javascript: 'javascript',
  json: 'json',
  jsonc: 'javascript',
  bash: 'bash',
  sh: 'bash',
  shell: 'bash',
  zsh: 'bash',
  py: 'python',
  python: 'python',
  rs: 'rust',
  rust: 'rust',
  toml: 'ini',
  ini: 'ini',
  yml: 'yaml',
  yaml: 'yaml',
  html: 'xml',
  xml: 'xml',
  svg: 'xml',
  css: 'css',
  math: 'latex',
  tex: 'latex',
  latex: 'latex',
};

const DISPLAY_LABELS: Record<string, string> = {
  ts: 'TypeScript',
  tsx: 'TSX',
  typescript: 'TypeScript',
  js: 'JavaScript',
  jsx: 'JSX',
  javascript: 'JavaScript',
  json: 'JSON',
  jsonc: 'JSONC',
  bash: 'Bash',
  sh: 'Shell',
  shell: 'Shell',
  py: 'Python',
  python: 'Python',
  rs: 'Rust',
  rust: 'Rust',
  toml: 'TOML',
  yml: 'YAML',
  yaml: 'YAML',
  html: 'HTML',
  css: 'CSS',
  math: 'Math',
  text: 'Plain Text',
};

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function getDisplayLanguage(lang: string): string {
  const normalized = (lang || 'text').trim().toLowerCase();
  return DISPLAY_LABELS[normalized] || normalized.toUpperCase();
}

export function highlightCode(
  code: string,
  lang: string
): { html: string; language: string; displayLabel: string } {
  const normalized = (lang || 'text').trim().toLowerCase();
  const mapped = LANG_MAP[normalized];
  const displayLabel = getDisplayLanguage(normalized);

  if (!mapped || normalized === 'text' || normalized === 'plaintext') {
    return {
      html: escapeHtml(code),
      language: 'plaintext',
      displayLabel,
    };
  }

  try {
    const result = hljs.highlight(code, { language: mapped, ignoreIllegals: true });
    return {
      html: result.value,
      language: mapped,
      displayLabel,
    };
  } catch {
    return {
      html: escapeHtml(code),
      language: 'plaintext',
      displayLabel,
    };
  }
}

/**
 * Normalizes known Mermaid authoring quirks (such as missing semicolons on HTML
 * entities like `&quot&quot;` or raw `\n` inside quoted node labels) and optionally
 * strips dark-only `classDef` / `class` lines when rendering in light mode so contrast
 * stays legible in both themes.
 */
export function sanitizeMermaidChart(chart: string, theme: 'dark' | 'light' = 'dark'): string {
  let cleaned = chart
    .replace(/\r\n/g, '\n')
    // Fix malformed entity `&quot&quot;` found in FTS5 diagram
    .replace(/&quot&quot;/g, "''")
    .replace(/&quot;/g, "'")
    // Convert literal escaped `\n` inside quoted labels to `<br/>`
    .replace(/"([^"]*)"/g, (_match, inner: string) => {
      const normalized = inner.replace(/\\n/g, '<br/>').replace(/\n/g, '<br/>');
      return `"${normalized}"`;
    });

  // In light theme, override hardcoded dark-background classDef fills so labels remain crisp
  if (theme === 'light') {
    cleaned = cleaned
      .split('\n')
      .map((line) => {
        if (/^\s*classDef\s+/i.test(line)) {
          if (/classDef\s+terminal\b/i.test(line)) {
            return '  classDef terminal fill:#991B1B,stroke:#C60000,stroke-width:1.5px,color:#FFFFFF;';
          }
          if (/classDef\s+decision\b/i.test(line)) {
            return '  classDef decision fill:#FEF2F2,stroke:#C60000,stroke-width:1.2px,color:#141414;';
          }
          if (/classDef\s+good\b/i.test(line)) {
            return '  classDef good fill:#ECFDF5,stroke:#059669,stroke-width:1.2px,color:#064E3B;';
          }
          if (/classDef\s+warn\b/i.test(line)) {
            return '  classDef warn fill:#FFF7ED,stroke:#D97706,stroke-width:1.2px,color:#7C2D12;';
          }
          if (/classDef\s+data\b/i.test(line)) {
            return '  classDef data fill:#F0FDFA,stroke:#0D9488,stroke-width:1.2px,color:#134E4A;';
          }
          if (/classDef\s+note\b/i.test(line)) {
            return '  classDef note fill:#F5F3EE,stroke:#A8A29E,stroke-width:1px,color:#292524;';
          }
          return line.replace(/fill:#[0-9a-fA-F]{3,6}/g, 'fill:#FFFFFF')
            .replace(/stroke:#[0-9a-fA-F]{3,6}/g, 'stroke:#A8A29E')
            .replace(/color:#[0-9a-fA-F]{3,6}/g, 'color:#141414');
        }
        return line;
      })
      .join('\n');
  } else {
    // Harmonize dark mode classDef palette with zaujulio.com obsidian & crimson identity
    cleaned = cleaned
      .split('\n')
      .map((line) => {
        if (/^\s*classDef\s+step\b/i.test(line)) {
          return '  classDef step fill:#18181C,stroke:#3F3F46,stroke-width:1.2px,color:#F5F5F4;';
        }
        if (/^\s*classDef\s+cell\b/i.test(line)) {
          return '  classDef cell fill:#18181C,stroke:#52525B,stroke-width:1.2px,color:#F5F5F4;';
        }
        if (/^\s*classDef\s+decision\b/i.test(line)) {
          return '  classDef decision fill:#261416,stroke:#C60000,stroke-width:1.3px,color:#FEE2E2;';
        }
        if (/^\s*classDef\s+terminal\b/i.test(line)) {
          return '  classDef terminal fill:#991B1B,stroke:#E04F4F,stroke-width:1.5px,color:#FFFFFF;';
        }
        if (/^\s*classDef\s+note\b/i.test(line)) {
          return '  classDef note fill:#1C1917,stroke:#57534E,stroke-width:1px,color:#E7E5E4;';
        }
        return line;
      })
      .join('\n');
  }

  return cleaned.trim();
}
