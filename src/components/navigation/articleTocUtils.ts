import type { SectionNode } from "@indago/hyper-down";

/**
 * If an article wraps all real chapters under a single H1 title node, unwrap it so
 * the top-level chapters render cleanly as numbered depth-0 entries.
 */
export function normalizeTocSections(sections: SectionNode[]): SectionNode[] {
  if (sections.length === 1 && sections[0].level === 1 && sections[0].children.length > 0) {
    return sections[0].children;
  }
  return sections;
}

export interface FlattenedSection {
  id: string;
  title: string;
  depth: number;
  index: number;
  hasChildren: boolean;
}

/**
 * Depth-first flattening of a HyperDown section tree with level metadata.
 */
export function flattenSections(sections: SectionNode[]): FlattenedSection[] {
  const out: FlattenedSection[] = [];
  let index = 0;

  const walk = (nodes: SectionNode[], depth: number) => {
    for (const node of nodes) {
      out.push({
        id: node.id,
        title: node.title,
        depth,
        index,
        hasChildren: node.children.length > 0,
      });
      index++;
      if (node.children.length > 0) {
        walk(node.children, depth + 1);
      }
    }
  };

  walk(sections, 0);
  return out;
}

/**
 * Collects all ancestor IDs for every node matching `predicate`.
 */
export function collectAncestors(
  nodes: SectionNode[],
  predicate: (node: SectionNode) => boolean,
  trail: string[] = [],
  acc: Set<string> = new Set(),
): Set<string> {
  for (const node of nodes) {
    if (predicate(node)) {
      for (const ancestorId of trail) acc.add(ancestorId);
    }
    if (node.children.length > 0) {
      collectAncestors(node.children, predicate, [...trail, node.id], acc);
    }
  }
  return acc;
}

/**
 * Collects IDs of every branch node (nodes that have at least one child).
 */
export function collectBranchIds(nodes: SectionNode[], acc: Set<string> = new Set()): Set<string> {
  for (const node of nodes) {
    if (node.children.length > 0) {
      acc.add(node.id);
      collectBranchIds(node.children, acc);
    }
  }
  return acc;
}

/**
 * Finds a node's display title by ID anywhere in the section tree.
 */
export function findSectionTitle(nodes: SectionNode[], targetId: string): string | undefined {
  for (const node of nodes) {
    if (node.id === targetId) return node.title;
    if (node.children.length > 0) {
      const found = findSectionTitle(node.children, targetId);
      if (found) return found;
    }
  }
  return undefined;
}
