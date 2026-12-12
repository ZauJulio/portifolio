import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_PHOTO_SATURATION,
  buildMasonryTile,
  clampZoom,
  computeAlternatingColumnDrift,
  computePhotoSaturation,
  computeViewedRecencySaturation,
  getVisibleInfiniteInstances,
  interleaveMixedAspectRatios,
  positiveMod,
  recordViewedPhoto,
} from './infiniteCanvas';

test('positiveMod handles positive and negative coordinates seamlessly', () => {
  assert.equal(positiveMod(5, 10), 5);
  assert.equal(positiveMod(-1, 10), 9);
  assert.equal(positiveMod(-23, 10), 7);
});

test('clampZoom stays within supported zoom bounds including 65% mobile default', () => {
  assert.equal(clampZoom(0.1), 0.5);
  assert.equal(clampZoom(0.65), 0.65);
  assert.equal(clampZoom(1.2), 1.2);
  assert.equal(clampZoom(5), 1.65);
});

test('buildMasonryTile preserves authentic aspect ratios and arranges items without collisions', () => {
  const ratios = [1.5, 0.75, 1.3333, 0.5625, 1.5, 0.6667, 1.5, 0.75];
  const tile = buildMasonryTile(ratios.length, 4, 260, 18, ratios);
  assert.equal(tile.items.length, ratios.length);
  assert.equal(tile.tileWidth, 4 * (260 + 18));
  // Landscape 1.5 ratio => ~173px tall; portrait 0.5625 => ~462px tall
  const landscape = tile.items.find((i) => i.index === 0)!;
  const tallPortrait = tile.items.find((i) => i.index === 3)!;
  assert.equal(landscape.height, Math.round(260 / 1.5));
  assert.equal(tallPortrait.height, Math.round(260 / 0.5625));

  const polaroidTile = buildMasonryTile(2, 2, 272, 22, [1.5, 0.75], {
    horizontalPadding: 12,
    verticalExtra: 28,
  });
  assert.equal(polaroidTile.items[0].height, Math.round((272 - 12) / 1.5) + 28);
  assert.equal(polaroidTile.items[1].height, Math.round((272 - 12) / 0.75) + 28);
});

test('per-column wrapping produces ZERO vertical spacer gaps across tile seams', () => {
  const ratios = [1.5, 0.5625, 1.5, 0.75, 1.3333, 0.6667, 1.5, 1.5, 0.75, 0.6667];
  const gap = 18;
  const layout = buildMasonryTile(ratios.length, 4, 260, gap, ratios);

  const visible = getVisibleInfiniteInstances({
    layout,
    cameraX: 500,
    cameraY: 0,
    viewportWidth: 1600,
    viewportHeight: 2400,
    zoom: 1,
    overscan: 600,
  });

  // Group instances by exact worldX (each visual column) and verify every consecutive seam === gap
  const byX = new Map<number, typeof visible>();
  for (const inst of visible) {
    const arr = byX.get(inst.worldX) || [];
    arr.push(inst);
    byX.set(inst.worldX, arr);
  }

  assert.ok(byX.size >= 4);
  for (const [, colItems] of byX) {
    colItems.sort((a, b) => a.worldY - b.worldY);
    for (let i = 1; i < colItems.length; i++) {
      const prev = colItems[i - 1];
      const next = colItems[i];
      const actualGap = next.worldY - (prev.worldY + prev.height);
      assert.equal(actualGap, gap, `Expected exact gap ${gap}px, got ${actualGap}px`);
    }
  }
});

test('getVisibleInfiniteInstances returns populated tiles in all 4 scroll directions', () => {
  const layout = buildMasonryTile(18, 6, 260, 20);

  const center = getVisibleInfiniteInstances({
    layout,
    cameraX: 0,
    cameraY: 0,
    viewportWidth: 1440,
    viewportHeight: 900,
    zoom: 1,
  });
  const farNegative = getVisibleInfiniteInstances({
    layout,
    cameraX: -5000,
    cameraY: -4000,
    viewportWidth: 1440,
    viewportHeight: 900,
    zoom: 1,
  });
  const farPositive = getVisibleInfiniteInstances({
    layout,
    cameraX: 8500,
    cameraY: 7200,
    viewportWidth: 1440,
    viewportHeight: 900,
    zoom: 1,
  });

  assert.ok(center.length > 0);
  assert.ok(farNegative.length > 0);
  assert.ok(farPositive.length > 0);
  assert.ok(farNegative.some((inst) => inst.tileX < 0 && inst.tileY < 0));
  assert.ok(farPositive.some((inst) => inst.tileX > 0 && inst.tileY > 0));
});

test('saturation decays from most recently viewed (100%) to oldest and boosts within cursor/drag radius', () => {
  let viewed: string[] = [];
  viewed = recordViewedPhoto(viewed, 'photo-a');
  viewed = recordViewedPhoto(viewed, 'photo-b');
  viewed = recordViewedPhoto(viewed, 'photo-c');

  // Most recent ('photo-c') is 100%; older viewed photos decay monotonically
  const satC = computeViewedRecencySaturation('photo-c', viewed);
  const satB = computeViewedRecencySaturation('photo-b', viewed);
  const satA = computeViewedRecencySaturation('photo-a', viewed);
  const satUnviewed = computeViewedRecencySaturation('photo-z', viewed);

  assert.equal(satC, 1.0);
  assert.ok(satB < satC && satB > satA);
  assert.ok(satA > satUnviewed);
  assert.equal(satUnviewed, BASE_PHOTO_SATURATION);

  // Spotlight radius lifts an unviewed photo smoothly toward 100%, and wider drag radius reaches further
  const nearSat = computePhotoSaturation({
    photoId: 'photo-z',
    viewedOrder: viewed,
    centerX: 400,
    centerY: 300,
    focusX: 400,
    focusY: 300,
    radius: 220,
  });
  assert.equal(nearSat, 1.0);

  const midRest = computePhotoSaturation({
    photoId: 'photo-z',
    viewedOrder: viewed,
    centerX: 660,
    centerY: 300,
    focusX: 400,
    focusY: 300,
    radius: 220,
  });
  const midDrag = computePhotoSaturation({
    photoId: 'photo-z',
    viewedOrder: viewed,
    centerX: 660,
    centerY: 300,
    focusX: 400,
    focusY: 300,
    radius: 380,
  });
  assert.equal(midRest, BASE_PHOTO_SATURATION);
  assert.ok(midDrag > BASE_PHOTO_SATURATION);
});

test('interleaveMixedAspectRatios mixes portraits, standard 4:3, and wide 3:2 frames into a varied mosaic', () => {
  const clustered = [
    { id: 'w1', aspectRatio: 1.5 },
    { id: 'w2', aspectRatio: 1.5 },
    { id: 'w3', aspectRatio: 1.5 },
    { id: 'w4', aspectRatio: 1.5 },
    { id: 'p1', aspectRatio: 0.6667 },
    { id: 'p2', aspectRatio: 0.5625 },
    { id: 'p3', aspectRatio: 0.75 },
    { id: 'p4', aspectRatio: 0.6667 },
    { id: 's1', aspectRatio: 1.3333 },
    { id: 's2', aspectRatio: 1.3333 },
    { id: 's3', aspectRatio: 1.3333 },
    { id: 's4', aspectRatio: 1.3333 },
  ];

  const mixed = interleaveMixedAspectRatios(clustered);
  assert.equal(mixed.length, clustered.length);
  assert.deepEqual(
    new Set(mixed.map((item) => item.id)),
    new Set(clustered.map((item) => item.id))
  );

  // First 6 items should alternate portrait -> wide -> standard -> portrait -> standard -> wide
  assert.ok(mixed[0].aspectRatio < 0.98);
  assert.ok(mixed[1].aspectRatio > 1.38);
  assert.ok(mixed[2].aspectRatio >= 0.98 && mixed[2].aspectRatio <= 1.38);
  assert.ok(mixed[3].aspectRatio < 0.98);
  assert.ok(mixed[4].aspectRatio >= 0.98 && mixed[4].aspectRatio <= 1.38);
  assert.ok(mixed[5].aspectRatio > 1.38);
});

test('computeAlternatingColumnDrift moves even columns up and odd columns down seamlessly', () => {
  const colHeight = 1200;
  const evenOffset = computeAlternatingColumnDrift(2, 0, colHeight, 20);
  const oddOffset = computeAlternatingColumnDrift(2, 1, colHeight, 20);

  assert.equal(evenOffset, -40);
  assert.equal(oddOffset, 40);

  // Seamless modulo wrap after one full column height cycle
  const wrappedOdd = computeAlternatingColumnDrift(65, 1, colHeight, 20); // 1300 % 1200 = 100
  assert.equal(wrappedOdd, 100);
});


