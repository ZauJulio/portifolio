import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBookcaseTiers } from './bookShelfLayout';

test('buildBookcaseTiers keeps all current books on the same wide shelf when they fit', () => {
  const sample = ['1984', 'dracula', 'hunger-games', 'divergent', 'harry-potter'];
  const tiers = buildBookcaseTiers(sample, { maxPerTier: 10, minTiers: 1 });

  assert.equal(tiers.length, 1);
  assert.deepEqual(tiers[0].items, sample);
  assert.equal(tiers[0].hasRearOakApron, true);
});

test('buildBookcaseTiers only descends to lower shelves when collection exceeds wide shelf capacity', () => {
  const many = Array.from({ length: 14 }, (_, idx) => `book-${idx + 1}`);
  const tiers = buildBookcaseTiers(many, { maxPerTier: 10, minTiers: 1 });

  assert.equal(tiers.length, 2);
  assert.equal(tiers[0].items.length, 10);
  assert.equal(tiers[1].items.length, 4);
  assert.equal(tiers[1].hasRearOakApron, true);
});
