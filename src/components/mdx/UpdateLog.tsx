import type { ReactNode } from "react";

interface UpdateEntry {
  date: string;
  children: ReactNode;
}

export function Update({ date, children }: UpdateEntry) {
  return (
    <div className="flex gap-4 py-3 border-b border-stone-200 dark:border-stone-800/70 last:border-b-0">
      <time
        dateTime={date}
        className="shrink-0 text-xs font-mono text-[#A30000] dark:text-[#F87171] pt-0.5 tabular-nums"
      >
        {date}
      </time>
      <div className="text-sm text-stone-700 dark:text-stone-300 [&>p]:m-0">{children}</div>
    </div>
  );
}

export function UpdateLog({ children }: { children: ReactNode }) {
  return (
    <section className="mt-12 pt-8 border-t border-stone-200 dark:border-stone-800">
      <h2
        id="updates"
        className="font-serif text-lg font-medium mb-4 text-[#141414] dark:text-stone-100"
      >
        Updates
      </h2>
      <div className="space-y-0">{children}</div>
    </section>
  );
}
