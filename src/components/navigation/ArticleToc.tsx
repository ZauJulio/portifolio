import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import { ChevronRight, ListTree, X } from "lucide-react";

import { flattenSectionIds, useActiveSection } from "@/hooks/use-active-section";

import { ArticleSearchBar } from "./ArticleSearchBar";
import {
  collectAncestors,
  collectBranchIds,
  findSectionTitle,
  normalizeTocSections,
} from "./articleTocUtils";

import type { SectionNode } from "@indago/hyper-down";

interface ArticleTocProps {
  sections: SectionNode[];
  articleSlug?: string;
  readProgress?: number;
}

interface TocBranchProps {
  nodes: SectionNode[];
  depth: number;
  activeId: string;
  expanded: Set<string>;
  onToggle: (id: string) => void;
  onSelect: (id: string) => void;
  activeLinkRef: React.RefObject<HTMLAnchorElement | null>;
}

function TocBranch({
  nodes,
  depth,
  activeId,
  expanded,
  onToggle,
  onSelect,
  activeLinkRef,
}: TocBranchProps) {
  const { t } = useTranslation();

  return (
    <ul
      className={
        depth === 0
          ? "space-y-0.5 border-l border-stone-200 dark:border-stone-800"
          : "mt-0.5 ml-3.5 pl-2.5 space-y-0.5 border-l border-stone-200/80 dark:border-stone-800/80"
      }
    >
      {nodes.map((node, idx) => {
        const hasChildren = node.children.length > 0;
        const isOpen = expanded.has(node.id);
        const isActive = activeId === node.id;
        const badges = node.badges ?? [];

        return (
          <li key={node.id} className="relative">
            <div className="flex items-start gap-1">
              <a
                ref={isActive ? activeLinkRef : undefined}
                href={`#${node.id}`}
                aria-current={isActive ? "location" : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  onSelect(node.id);
                }}
                className={`group relative flex-1 min-w-0 flex items-baseline gap-2 py-1.5 pr-1.5 transition-colors no-underline ${
                  depth === 0 ? "-ml-px pl-3.5 border-l-2" : "-ml-[11px] pl-3 border-l-2"
                } ${
                  isActive
                    ? "border-[#C60000] dark:border-[#F87171] text-[#A30000] dark:text-[#F87171] font-medium"
                    : "border-transparent text-stone-600 dark:text-stone-400 hover:border-stone-400 dark:hover:border-stone-600 hover:text-[#141414] dark:hover:text-stone-100"
                }`}
              >
                {depth === 0 && (
                  <span
                    aria-hidden="true"
                    className={`font-mono text-[10px] tabular-nums shrink-0 ${
                      isActive
                        ? "text-[#C60000] dark:text-[#F87171]"
                        : "text-stone-400 dark:text-stone-600 group-hover:text-stone-600 dark:group-hover:text-stone-400"
                    }`}
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                )}
                <span
                  className={`min-w-0 flex-1 text-[13px] leading-snug break-words ${
                    node.bold ? "font-semibold" : ""
                  }`}
                >
                  {node.title}
                  {badges.length > 0 && (
                    <span className="inline-flex flex-wrap items-center gap-1.5 ml-1.5 align-baseline">
                      {badges.map((badge) => (
                        <span
                          key={`${badge.label}-${badge.color}`}
                          className="font-mono text-[10px] uppercase tracking-wider font-semibold"
                          style={{ color: badge.color }}
                        >
                          · {badge.label}
                        </span>
                      ))}
                    </span>
                  )}
                </span>
              </a>

              {hasChildren && (
                <button
                  type="button"
                  onClick={() => onToggle(node.id)}
                  aria-expanded={isOpen}
                  aria-label={
                    isOpen ? t(($) => $.articles.closeSections) : t(($) => $.articles.openSections)
                  }
                  className="mt-1 w-6 h-6 rounded-md inline-flex items-center justify-center text-stone-400 dark:text-stone-500 hover:text-[#141414] dark:hover:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-800/70 transition-colors shrink-0 cursor-pointer"
                >
                  <ChevronRight
                    className={`w-3.5 h-3.5 transition-transform duration-150 ${
                      isOpen ? "rotate-90" : ""
                    }`}
                  />
                </button>
              )}
            </div>

            {hasChildren && isOpen && (
              <TocBranch
                nodes={node.children}
                depth={depth + 1}
                activeId={activeId}
                expanded={expanded}
                onToggle={onToggle}
                onSelect={onSelect}
                activeLinkRef={activeLinkRef}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Editorial Table of Contents ("Sumário") for long-form articles.
 * Features a sticky hairline rail on desktop, scroll-spy active tracking,
 * collapsible nested branches, reading progress readout, and a compact
 * slide-over sheet on mobile viewports.
 */
export function ArticleToc({ sections, articleSlug, readProgress = 0 }: ArticleTocProps) {
  const { t } = useTranslation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [compress, setCompress] = useState(false);
  const desktopActiveRef = useRef<HTMLAnchorElement | null>(null);
  const mobileActiveRef = useRef<HTMLAnchorElement | null>(null);

  const normalizedSections = useMemo(() => normalizeTocSections(sections), [sections]);
  const ids = useMemo(() => flattenSectionIds(normalizedSections), [normalizedSections]);
  const activeId = useActiveSection(ids);
  const activeIndex = useMemo(() => {
    const idx = ids.indexOf(activeId);
    return idx >= 0 ? idx + 1 : 1;
  }, [ids, activeId]);

  const activeTitle = useMemo(
    () => findSectionTitle(normalizedSections, activeId) || normalizedSections[0]?.title || "",
    [normalizedSections, activeId],
  );

  const allBranches = useMemo(() => collectBranchIds(normalizedSections), [normalizedSections]);
  const boldAncestors = useMemo(
    () => collectAncestors(normalizedSections, (node) => Boolean(node.bold)),
    [normalizedSections],
  );
  const activeAncestors = useMemo(
    () =>
      activeId
        ? collectAncestors(normalizedSections, (node) => node.id === activeId)
        : new Set<string>(),
    [normalizedSections, activeId],
  );

  useEffect(() => {
    const check = () => {
      setCompress(ids.length > 14 && window.innerHeight < 860);
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, [ids.length]);

  const seedKey = useMemo(
    () => `${compress ? "1" : "0"}:${[...allBranches].join(",")}`,
    [compress, allBranches],
  );
  const [toggleState, setToggleState] = useState<{
    seedKey: string;
    overrides: Map<string, boolean>;
  }>(() => ({ seedKey, overrides: new Map() }));

  const expanded = useMemo(() => {
    const next = new Set(compress ? boldAncestors : allBranches);
    if (toggleState.seedKey === seedKey) {
      for (const [id, open] of toggleState.overrides) {
        if (open) next.add(id);
        else next.delete(id);
      }
    }
    for (const id of activeAncestors) next.add(id);
    return next;
  }, [compress, boldAncestors, allBranches, activeAncestors, toggleState, seedKey]);

  const toggleBranch = (id: string) => {
    const currentlyOpen = expanded.has(id);
    setToggleState((prev) => {
      const nextOverrides =
        prev.seedKey === seedKey ? new Map(prev.overrides) : new Map<string, boolean>();
      nextOverrides.set(id, !currentlyOpen);
      return { seedKey, overrides: nextOverrides };
    });
  };

  // Keep active link gently visible inside the scrollable desktop TOC container
  useEffect(() => {
    const link = desktopActiveRef.current;
    if (!link) return;
    const container = link.closest("[data-toc-scroll]");
    if (!container) return;
    const cRect = container.getBoundingClientRect();
    const lRect = link.getBoundingClientRect();
    if (lRect.top < cRect.top + 32 || lRect.bottom > cRect.bottom - 32) {
      link.scrollIntoView({ block: "nearest" });
    }
  }, [activeId]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  const handleSelect = (id: string) => {
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `#${id}`);
    }
    setMobileOpen(false);
  };

  if (normalizedSections.length === 0) return null;

  const clampedProgress = Math.min(100, Math.max(0, Math.round(readProgress)));

  return (
    <>
      {/* Desktop Editorial Sticky TOC Rail */}
      <aside
        data-testid="article-toc-desktop"
        aria-label={t(($) => $.articles.sectionsTitle)}
        className="hidden lg:flex lg:flex-col shrink-0 w-64 self-start sticky top-20 max-h-[calc(100vh-6.5rem)]"
      >
        <ArticleSearchBar
          articleSlug={articleSlug}
          onJumpToSection={handleSelect}
          testId="article-toc-search"
        />

        <div className="border-t-2 border-[#141414] dark:border-stone-600 pt-3.5 pb-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[#141414] dark:text-stone-200">
              <ListTree className="w-3.5 h-3.5 text-[#A30000] dark:text-[#F87171]" />
              {t(($) => $.articles.sectionsTitle)}
            </span>
            <span className="text-[11px] font-mono text-stone-500 dark:text-stone-400 tabular-nums">
              {String(activeIndex).padStart(2, "0")}/{String(ids.length).padStart(2, "0")} ·{" "}
              {clampedProgress}%
            </span>
          </div>

          <div
            aria-hidden="true"
            className="mt-2.5 h-[2px] w-full bg-stone-200 dark:bg-stone-800 overflow-hidden"
          >
            <div
              className="h-full bg-[#C60000] dark:bg-[#F87171] transition-[width] duration-150 ease-out"
              style={{ width: `${clampedProgress}%` }}
            />
          </div>
        </div>

        <nav
          data-toc-scroll
          aria-label={t(($) => $.articles.sectionsTitle)}
          className="overflow-y-auto overflow-x-hidden pr-1 pb-6 [scrollbar-width:thin] [scrollbar-color:rgba(120,113,108,0.35)_transparent]"
        >
          <TocBranch
            nodes={normalizedSections}
            depth={0}
            activeId={activeId}
            expanded={expanded}
            onToggle={toggleBranch}
            onSelect={handleSelect}
            activeLinkRef={desktopActiveRef}
          />
        </nav>
      </aside>

      {/* Mobile Compact Floating TOC Trigger */}
      <div className="lg:hidden fixed bottom-5 right-4 z-30">
        <button
          type="button"
          data-testid="article-toc-mobile-trigger"
          onClick={() => setMobileOpen(true)}
          aria-label={t(($) => $.articles.openSections)}
          aria-expanded={mobileOpen}
          className="inline-flex items-center gap-2.5 max-w-[230px] h-10 px-3.5 rounded-xl border border-stone-300/90 dark:border-stone-700/90 bg-white/95 dark:bg-[#16161A]/95 backdrop-blur-md text-[#141414] dark:text-stone-100 shadow-lg hover:border-[#A30000] dark:hover:border-[#F87171] transition-colors cursor-pointer"
        >
          <ListTree className="w-4 h-4 text-[#A30000] dark:text-[#F87171] shrink-0" />
          <span className="text-xs font-medium truncate">
            {activeTitle || t(($) => $.articles.sectionsTitle)}
          </span>
          <span className="text-[10px] font-mono text-stone-500 dark:text-stone-400 tabular-nums shrink-0">
            {clampedProgress}%
          </span>
        </button>
      </div>

      {/* Mobile Slide-Over TOC Sheet */}
      {mobileOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <dialog
            open
            data-testid="article-toc-mobile-drawer"
            aria-modal="true"
            aria-label={t(($) => $.articles.sectionsTitle)}
            className="lg:hidden fixed inset-0 z-50 m-0 max-w-none max-h-none w-full h-full border-0 p-0 bg-transparent flex justify-end"
          >
            <button
              type="button"
              aria-label={t(($) => $.articles.closeSections)}
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-black/55 backdrop-blur-xs cursor-default"
            />
            <div className="relative z-10 w-[86vw] max-w-sm h-full bg-[#F6F4EF] dark:bg-[#111113] text-[#141414] dark:text-stone-100 border-l border-stone-200 dark:border-stone-800 shadow-2xl flex flex-col">
              <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-stone-200 dark:border-stone-800 bg-white/80 dark:bg-[#161619]">
                <div className="min-w-0">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[#A30000] dark:text-[#F87171]">
                    <ListTree className="w-3.5 h-3.5" />
                    {t(($) => $.articles.sectionsTitle)}
                  </p>
                  <p className="text-xs font-mono text-stone-500 dark:text-stone-400 tabular-nums mt-0.5">
                    {String(activeIndex).padStart(2, "0")} / {String(ids.length).padStart(2, "0")} ·{" "}
                    {clampedProgress}%
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label={t(($) => $.articles.closeSections)}
                  className="w-9 h-9 rounded-lg border border-stone-300 dark:border-stone-700 inline-flex items-center justify-center text-stone-600 dark:text-stone-300 hover:text-[#141414] dark:hover:text-white cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="px-5 pt-4 pb-0">
                <ArticleSearchBar
                  articleSlug={articleSlug}
                  onJumpToSection={handleSelect}
                  onNavigateDone={() => setMobileOpen(false)}
                  testId="article-toc-mobile-search"
                />
              </div>

              <nav
                aria-label={t(($) => $.articles.sectionsTitle)}
                className="flex-1 overflow-y-auto px-5 pb-4"
              >
                <TocBranch
                  nodes={normalizedSections}
                  depth={0}
                  activeId={activeId}
                  expanded={expanded}
                  onToggle={toggleBranch}
                  onSelect={handleSelect}
                  activeLinkRef={mobileActiveRef}
                />
              </nav>
            </div>
          </dialog>,
          document.body,
        )}
    </>
  );
}
