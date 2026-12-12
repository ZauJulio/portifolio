import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { ListTreeIcon, XIcon } from "lucide-react";

import { flattenSectionIds, useActiveSection } from "@/hooks/use-active-section";

import { Sidebar } from "./Sidebar";

import type { SectionNode } from "@indago/hyper-down";

import "./sidebar.css";

/**
 * Tutorial section navigator (only rendered for `tutorial`-tagged articles).
 */
export function TutorialSidebar({ sections }: { sections: SectionNode[] }) {
  const { t } = useTranslation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [compress, setCompress] = useState(false);
  const [pastCover, setPastCover] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const ids = useMemo(() => flattenSectionIds(sections), [sections]);
  const activeId = useActiveSection(ids);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => setPastCover(entry.boundingClientRect.top < 80),
      { rootMargin: "-80px 0px 0px 0px", threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const ROW = 30;
    const check = () => setCompress(ids.length * ROW > window.innerHeight * 0.72);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, [ids.length]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);

  const onSelect = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    history.pushState(null, "", `#${id}`);
    setMobileOpen(false);
  };

  if (sections.length === 0) return null;

  const tree = (
    <Sidebar
      sections={sections}
      activeId={activeId}
      compress={compress}
      onSelect={onSelect}
      activeLinkClassName="bg-stone-200/70 dark:bg-white/[0.06] font-medium"
    />
  );

  const heading = (
    <p className="px-2 py-4 pb-2 text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
      {t(($) => $.articles.sectionsTitle)}
    </p>
  );

  return (
    <>
      <div ref={sentinelRef} aria-hidden="true" className="absolute h-0 w-0" />

      <aside
        aria-label={t(($) => $.articles.sectionsTitle)}
        className="hidden lg:block shrink-0 w-60 self-start sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto overflow-x-hidden tutorial-scroll pr-2"
      >
        {heading}
        {tree}
      </aside>

      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        aria-label={t(($) => $.articles.openSections)}
        aria-hidden={!pastCover}
        tabIndex={pastCover ? 0 : -1}
        className={`lg:hidden fixed left-4 top-20 z-30 inline-flex items-center justify-center size-10 rounded-lg border border-stone-300 dark:border-stone-800 bg-white/90 dark:bg-[#141416]/90 backdrop-blur-md text-stone-700 dark:text-stone-300 hover:text-[#A30000] dark:hover:text-[#F87171] hover:border-[#A30000]/50 shadow-sm transition-all cursor-pointer ${
          pastCover ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <ListTreeIcon className="size-5" />
      </button>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <nav
            aria-label={t(($) => $.articles.sectionsTitle)}
            className="absolute inset-0 w-full bg-[#F6F4EF] dark:bg-[#0D0D0E] text-[#141414] dark:text-stone-100 flex flex-col"
          >
            <div className="flex items-center justify-between px-4 py-4 border-b border-stone-200 dark:border-stone-800">
              <span className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                {t(($) => $.articles.sectionsTitle)}
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label={t(($) => $.articles.closeSections)}
                className="text-stone-500 dark:text-stone-400 hover:text-[#141414] dark:hover:text-white transition-colors cursor-pointer"
              >
                <XIcon className="size-5" />
              </button>
            </div>
            <div className="tutorial-scroll flex-1 overflow-y-auto overflow-x-hidden px-2 py-3">
              {tree}
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
