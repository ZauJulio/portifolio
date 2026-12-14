import type { ThemeMode } from "@/context/ThemeContext";

export interface MermaidThemeVariables {
  background: string;
  primaryColor: string;
  primaryTextColor: string;
  primaryBorderColor: string;
  secondaryColor: string;
  secondaryTextColor: string;
  secondaryBorderColor: string;
  tertiaryColor: string;
  tertiaryTextColor: string;
  tertiaryBorderColor: string;
  lineColor: string;
  textColor: string;
  mainBkg: string;
  nodeBorder: string;
  clusterBkg: string;
  clusterBorder: string;
  titleColor: string;
  edgeLabelBackground: string;
  actorBkg: string;
  actorBorder: string;
  actorTextColor: string;
  actorLineColor: string;
  signalColor: string;
  signalTextColor: string;
  labelBoxBkgColor: string;
  labelBoxBorderColor: string;
  labelTextColor: string;
  noteBkgColor: string;
  noteBorderColor: string;
  noteTextColor: string;
  fontSize: string;
}

export interface MermaidEditorialConfig {
  startOnLoad: false;
  securityLevel: "loose";
  theme: "base";
  darkMode: boolean;
  fontFamily: string;
  themeVariables: MermaidThemeVariables;
  flowchart: {
    curve: "basis";
    padding: number;
    nodeSpacing: number;
    rankSpacing: number;
    htmlLabels: boolean;
  };
}

const FONT_FAMILY =
  '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

const DARK_THEME_VARIABLES: MermaidThemeVariables = {
  background: "#111114",
  primaryColor: "#1C1C21",
  primaryTextColor: "#F5F5F4",
  primaryBorderColor: "#C60000",
  secondaryColor: "#18181C",
  secondaryTextColor: "#E7E5E4",
  secondaryBorderColor: "#57534E",
  tertiaryColor: "#16161A",
  tertiaryTextColor: "#D6D3D1",
  tertiaryBorderColor: "#3F3F46",
  lineColor: "#A8A29E",
  textColor: "#F5F5F4",
  mainBkg: "#1C1C21",
  nodeBorder: "#C60000",
  clusterBkg: "#151519",
  clusterBorder: "#3F3F46",
  titleColor: "#F5F5F4",
  edgeLabelBackground: "#141418",
  actorBkg: "#1C1C21",
  actorBorder: "#C60000",
  actorTextColor: "#F5F5F4",
  actorLineColor: "#57534E",
  signalColor: "#D6D3D1",
  signalTextColor: "#F5F5F4",
  labelBoxBkgColor: "#18181C",
  labelBoxBorderColor: "#44403C",
  labelTextColor: "#E7E5E4",
  noteBkgColor: "#261518",
  noteBorderColor: "#C60000",
  noteTextColor: "#F5F5F4",
  fontSize: "13px",
};

const LIGHT_THEME_VARIABLES: MermaidThemeVariables = {
  background: "#F6F4EF",
  primaryColor: "#FFFFFF",
  primaryTextColor: "#141414",
  primaryBorderColor: "#A30000",
  secondaryColor: "#F1EFEA",
  secondaryTextColor: "#292524",
  secondaryBorderColor: "#A8A29E",
  tertiaryColor: "#ECE8DF",
  tertiaryTextColor: "#292524",
  tertiaryBorderColor: "#C7C2B8",
  lineColor: "#57534E",
  textColor: "#141414",
  mainBkg: "#FFFFFF",
  nodeBorder: "#A30000",
  clusterBkg: "#EFECE4",
  clusterBorder: "#C7C2B8",
  titleColor: "#141414",
  edgeLabelBackground: "#F6F4EF",
  actorBkg: "#FFFFFF",
  actorBorder: "#A30000",
  actorTextColor: "#141414",
  actorLineColor: "#78716C",
  signalColor: "#44403C",
  signalTextColor: "#141414",
  labelBoxBkgColor: "#FFFFFF",
  labelBoxBorderColor: "#D6D3D1",
  labelTextColor: "#292524",
  noteBkgColor: "#FDF2F2",
  noteBorderColor: "#A30000",
  noteTextColor: "#141414",
  fontSize: "13px",
};

/**
 * Editorial classDef overrides harmonized to the site's warm-paper / charcoal / crimson palette.
 * Keeps semantic node hierarchy clear while eliminating mismatched legacy indigo/teal fills.
 */
const EDITORIAL_CLASS_DEFS: Record<ThemeMode, Record<string, string>> = {
  dark: {
    be: "fill:#1C1C21,stroke:#78716C,stroke-width:1.2px,color:#F5F5F4",
    bus: "fill:#1C1C21,stroke:#78716C,stroke-width:1.2px,color:#F5F5F4",
    step: "fill:#1C1C21,stroke:#78716C,stroke-width:1.2px,color:#F5F5F4",
    cell: "fill:#1C1C21,stroke:#78716C,stroke-width:1.2px,color:#F5F5F4",
    fe: "fill:#201B19,stroke:#C88A55,stroke-width:1.2px,color:#F7EDE2",
    local: "fill:#201B19,stroke:#C88A55,stroke-width:1.2px,color:#F7EDE2",
    data: "fill:#201B19,stroke:#C88A55,stroke-width:1.2px,color:#F7EDE2",
    ext: "fill:#1A1A1F,stroke:#A8A29E,stroke-width:1.2px,color:#E7E5E4",
    note: "fill:#1A1A1F,stroke:#A8A29E,stroke-width:1.2px,color:#E7E5E4",
    decision: "fill:#261518,stroke:#E04F4F,stroke-width:1.3px,color:#FEE2E2",
    terminal: "fill:#2E1418,stroke:#C60000,stroke-width:1.5px,color:#FFFFFF",
    remote: "fill:#2E1418,stroke:#E04F4F,stroke-width:1.4px,color:#FEE2E2",
    good: "fill:#14241E,stroke:#4E9A7A,stroke-width:1.2px,color:#D8F3E7",
    warn: "fill:#2A1D14,stroke:#D97736,stroke-width:1.2px,color:#FDEBD8",
  },
  light: {
    be: "fill:#FFFFFF,stroke:#78716C,stroke-width:1.2px,color:#141414",
    bus: "fill:#FFFFFF,stroke:#78716C,stroke-width:1.2px,color:#141414",
    step: "fill:#FFFFFF,stroke:#78716C,stroke-width:1.2px,color:#141414",
    cell: "fill:#FFFFFF,stroke:#78716C,stroke-width:1.2px,color:#141414",
    fe: "fill:#F7F1E8,stroke:#9A6B3F,stroke-width:1.2px,color:#292524",
    local: "fill:#F7F1E8,stroke:#9A6B3F,stroke-width:1.2px,color:#292524",
    data: "fill:#F7F1E8,stroke:#9A6B3F,stroke-width:1.2px,color:#292524",
    ext: "fill:#EFECE4,stroke:#78716C,stroke-width:1.2px,color:#292524",
    note: "fill:#EFECE4,stroke:#78716C,stroke-width:1.2px,color:#292524",
    decision: "fill:#FDF2F2,stroke:#A30000,stroke-width:1.3px,color:#7F1D1D",
    terminal: "fill:#A30000,stroke:#7F0000,stroke-width:1.4px,color:#FFFFFF",
    remote: "fill:#FDF2F2,stroke:#C60000,stroke-width:1.4px,color:#7F1D1D",
    good: "fill:#ECF6F1,stroke:#2F7A5E,stroke-width:1.2px,color:#143D2E",
    warn: "fill:#FDF4EB,stroke:#B45309,stroke-width:1.2px,color:#7C2D12",
  },
};

export function getMermaidConfig(theme: ThemeMode): MermaidEditorialConfig {
  return {
    startOnLoad: false,
    securityLevel: "loose",
    theme: "base",
    darkMode: theme === "dark",
    fontFamily: FONT_FAMILY,
    themeVariables: theme === "dark" ? DARK_THEME_VARIABLES : LIGHT_THEME_VARIABLES,
    flowchart: {
      curve: "basis",
      padding: 14,
      nodeSpacing: 44,
      rankSpacing: 52,
      htmlLabels: true,
    },
  };
}

/**
 * Rewrites known semantic `classDef` declarations in Mermaid source to match the active site theme.
 */
export function applyEditorialMermaidTheme(code: string, theme: ThemeMode): string {
  const palette = EDITORIAL_CLASS_DEFS[theme];
  return code.replace(
    /^([ \t]*classDef[ \t]+)([a-zA-Z0-9_-]+)([ \t]+)([^\r\n;]+)(;?)[ \t]*$/gm,
    (fullMatch, prefix: string, className: string, sep: string, _style: string, semi: string) => {
      const mapped = palette[className.toLowerCase()];
      if (!mapped) return fullMatch;
      return `${prefix}${className}${sep}${mapped}${semi}`;
    },
  );
}
