import { describe, expect, it } from "vitest";

import { parseCodeLanguage } from "@/components/icons/CodeLanguageIcon";
import {
  applyEditorialMermaidTheme,
  getMermaidConfig,
} from "@/components/mdx/mermaid/mermaidTheme";

describe("parseCodeLanguage", () => {
  it("normalizes common language class names from rehype-highlight / MDX", () => {
    expect(parseCodeLanguage("hljs language-ts")).toEqual({ id: "ts", label: "TypeScript" });
    expect(parseCodeLanguage("hljs language-tsx")).toEqual({ id: "tsx", label: "TSX" });
    expect(parseCodeLanguage("hljs language-python")).toEqual({ id: "python", label: "Python" });
    expect(parseCodeLanguage("hljs language-rust")).toEqual({ id: "rust", label: "Rust" });
    expect(parseCodeLanguage("hljs language-bash")).toEqual({ id: "bash", label: "Bash" });
    expect(parseCodeLanguage("hljs language-jsonc")).toEqual({ id: "jsonc", label: "JSONC" });
    expect(parseCodeLanguage("hljs language-toml")).toEqual({ id: "toml", label: "TOML" });
    expect(parseCodeLanguage("hljs language-yaml")).toEqual({ id: "yaml", label: "YAML" });
    expect(parseCodeLanguage("hljs language-text")).toEqual({ id: "text", label: "Plain Text" });
  });

  it("handles unknown and missing language classes gracefully", () => {
    expect(parseCodeLanguage(undefined)).toEqual({ id: "text", label: "Code" });
    expect(parseCodeLanguage("hljs")).toEqual({ id: "text", label: "Code" });
    expect(parseCodeLanguage("language-zig")).toEqual({ id: "zig", label: "ZIG" });
    expect(parseCodeLanguage("language-elixir")).toEqual({ id: "elixir", label: "Elixir" });
  });
});

describe("Mermaid editorial theme", () => {
  it("produces distinct light and dark editorial palettes using base theme", () => {
    const darkCfg = getMermaidConfig("dark");
    const lightCfg = getMermaidConfig("light");

    expect(darkCfg.theme).toBe("base");
    expect(lightCfg.theme).toBe("base");
    expect(darkCfg.darkMode).toBe(true);
    expect(lightCfg.darkMode).toBe(false);
    expect(darkCfg.themeVariables.background).toBe("#111114");
    expect(lightCfg.themeVariables.background).toBe("#F6F4EF");
    expect(darkCfg.themeVariables.primaryBorderColor).toBe("#C60000");
    expect(lightCfg.themeVariables.primaryBorderColor).toBe("#A30000");
  });

  it("rewrites legacy semantic classDef declarations for both light and dark modes while preserving unknown classes", () => {
    const sample = [
      "flowchart TD",
      "  A --> B",
      "  classDef fe fill:#0f766e,stroke:#2dd4bf,color:#ccfbf1;",
      "  classDef be fill:#1e293b,stroke:#6366f1,color:#e2e8f0;",
      "  classDef custom fill:#123456,stroke:#654321,color:#ffffff;",
    ].join("\n");

    const darkThemed = applyEditorialMermaidTheme(sample, "dark");
    const lightThemed = applyEditorialMermaidTheme(sample, "light");

    expect(darkThemed).not.toContain("#6366f1");
    expect(darkThemed).not.toContain("#2dd4bf");
    expect(darkThemed).toContain("classDef be fill:#1C1C21");
    expect(darkThemed).toContain("classDef custom fill:#123456");

    expect(lightThemed).not.toContain("#6366f1");
    expect(lightThemed).toContain("classDef be fill:#FFFFFF");
    expect(lightThemed).toContain("classDef fe fill:#F7F1E8");
    expect(lightThemed).toContain("classDef custom fill:#123456");
  });
});
