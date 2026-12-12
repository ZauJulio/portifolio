export interface BookcaseTier<T> {
  tierIndex: number;
  label: string;
  items: T[];
  hasRearOakApron: boolean;
}

/**
 * Distributes books across wide architectural wood-and-steel bookcase tiers.
 * Keeps all books together on the same wide shelf by default (`maxPerTier: 10`, `minTiers: 1`),
 * descending into additional tiers only when the collection exceeds a single shelf's capacity.
 */
export function buildBookcaseTiers<T>(
  items: readonly T[],
  options?: { maxPerTier?: number; minTiers?: number },
): BookcaseTier<T>[] {
  const maxPerTier = Math.max(1, options?.maxPerTier ?? 10);
  const minTiers = Math.max(1, options?.minTiers ?? 1);
  const neededTiers = Math.max(minTiers, Math.ceil(items.length / maxPerTier));

  const tiers: BookcaseTier<T>[] = [];
  for (let i = 0; i < neededTiers; i++) {
    const start = i * maxPerTier;
    tiers.push({
      tierIndex: i,
      label: `N${String(i + 1).padStart(2, "0")}`,
      items: items.slice(start, start + maxPerTier),
      hasRearOakApron: i === 0 || i % 2 === 1,
    });
  }

  return tiers;
}
