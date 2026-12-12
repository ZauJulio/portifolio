import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_STUDIO_LIGHT,
  clampStudioLight,
  computeBookshelfShadowRig,
  studioLightToPercent,
} from './bookshelfMaterials';

test('DEFAULT_STUDIO_LIGHT is fixed at top-center', () => {
  assert.equal(DEFAULT_STUDIO_LIGHT.x, 0);
  assert.ok(DEFAULT_STUDIO_LIGHT.y < -0.5);
  const pct = studioLightToPercent(DEFAULT_STUDIO_LIGHT);
  assert.equal(pct.leftPct, 50);
  assert.ok(pct.topPct < 25);
});

test('clampStudioLight keeps dragged studio light cleanly inside studio bounds', () => {
  assert.deepEqual(clampStudioLight({ x: 5, y: -5 }), { x: 0.92, y: -0.88 });
  assert.deepEqual(clampStudioLight({ x: -3, y: 2 }), { x: -0.92, y: 0.45 });
});

test('computeBookshelfShadowRig shifts highlights and shadows opposite the movable light', () => {
  const rightLit = computeBookshelfShadowRig({ x: 0.9, y: -0.8 });
  const leftLit = computeBookshelfShadowRig({ x: -0.9, y: -0.8 });

  assert.ok(rightLit.bookSurfaceShadowOffsetX < 0, 'Right light casts book shadow left');
  assert.ok(leftLit.bookSurfaceShadowOffsetX > 0, 'Left light casts book shadow right');
  assert.ok(rightLit.plankSpecularPct > leftLit.plankSpecularPct);
});
