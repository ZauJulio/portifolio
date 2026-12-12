import { useState } from "react";

import { Check, Copy, Terminal } from "lucide-react";

const RUNNERS = [
  { id: "bun", label: "Bun", prefix: "bunx create-indago" },
  { id: "npm", label: "npm", prefix: "npx create-indago" },
  { id: "pnpm", label: "pnpm", prefix: "pnpm dlx create-indago" },
] as const;

const FRAMEWORKS = [
  { id: "vike", label: "Vike + React", flag: "--template vike-react" },
  { id: "vite", label: "Vite + React", flag: "--template vite-react" },
  { id: "astro", label: "Astro", flag: "--template astro" },
] as const;

export function ScaffoldBox({ projectName = "my-app" }: { projectName?: string }) {
  const [runner, setRunner] = useState<(typeof RUNNERS)[number]["id"]>("bun");
  const [framework, setFramework] = useState<(typeof FRAMEWORKS)[number]["id"]>("vike");
  const [copied, setCopied] = useState(false);

  const selectedRunner = RUNNERS.find((r) => r.id === runner) ?? RUNNERS[0];
  const selectedFramework = FRAMEWORKS.find((f) => f.id === framework) ?? FRAMEWORKS[0];
  const command = `${selectedRunner.prefix} ${projectName} ${selectedFramework.flag}`;

  const handleCopy = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(command).then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      });
    }
  };

  return (
    <div className="my-6 rounded-xl border border-stone-200 dark:border-stone-800 bg-[#F4F3EF] dark:bg-[#141417] overflow-hidden not-prose">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-stone-200 dark:border-stone-800 bg-white/60 dark:bg-[#19191D]">
        <div className="flex items-center gap-1.5">
          <Terminal className="w-3.5 h-3.5 text-[#A30000] dark:text-[#E04F4F]" />
          <div className="inline-flex items-center gap-1">
            {RUNNERS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setRunner(item.id)}
                className={`px-2 py-0.5 rounded text-xs font-mono transition-colors cursor-pointer ${
                  runner === item.id
                    ? "bg-[#141414] dark:bg-stone-100 text-white dark:text-[#141414]"
                    : "text-stone-600 dark:text-stone-400 hover:text-[#141414] dark:hover:text-white"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="inline-flex items-center gap-1">
          {FRAMEWORKS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFramework(item.id)}
              className={`px-2 py-0.5 rounded text-xs font-mono transition-colors cursor-pointer ${
                framework === item.id
                  ? "bg-[#C60000] text-white"
                  : "text-stone-600 dark:text-stone-400 hover:text-[#141414] dark:hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 px-4 py-3.5 font-mono text-xs sm:text-sm text-[#141414] dark:text-stone-100">
        <code className="overflow-x-auto whitespace-nowrap">
          <span className="select-none text-stone-400 dark:text-stone-500 mr-2">$</span>
          {command}
        </code>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy scaffold command"
          className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 text-xs text-stone-700 dark:text-stone-300 hover:text-[#141414] dark:hover:text-white transition-colors cursor-pointer"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-emerald-500" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
    </div>
  );
}
