import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateRibbonY,
  evaluateSmoothPointerDeflection,
  fuseGyroAndAccelToTarget,
  shouldTriggerMotionRipple,
} from './linksWavePhysics';

test('evaluateSmoothPointerDeflection has zero square-wave jump across dy = 0', () => {
  const pointer = { x: 500, y: 300, strength: 1, radius: 240 };
  const atCenter = evaluateSmoothPointerDeflection(500, 300, pointer);
  const justAbove = evaluateSmoothPointerDeflection(500, 299, pointer);
  const justBelow = evaluateSmoothPointerDeflection(500, 301, pointer);

  assert.equal(atCenter, 0, 'Deflection passes smoothly through zero at pointer center');
  assert.ok(
    Math.abs(justBelow - justAbove) < 2.5,
    `Adjacent pixels across pointer.y must change smoothly, got delta=${Math.abs(justBelow - justAbove)}`
  );
  assert.ok(justBelow > 0 && justAbove < 0, 'Repels smoothly outward on both sides');
});

test('evaluateSmoothPointerDeflection decays smoothly at distance', () => {
  const pointer = { x: 500, y: 300, strength: 1, radius: 240 };
  const nearPeak = Math.abs(evaluateSmoothPointerDeflection(500, 380, pointer));
  const far = Math.abs(evaluateSmoothPointerDeflection(500, 620, pointer));

  assert.ok(nearPeak > 15, 'Produces noticeable smooth curve deflection near pointer');
  assert.ok(far < 1.5, 'Decays smoothly toward zero far from pointer');
});

test('evaluateRibbonY produces continuous smooth transitions across adjacent horizontal points', () => {
  const pointer = { x: 600, y: 300, strength: 1, radius: 240 };
  let maxJump = 0;
  let prevY: number | null = null;
  const width = 1200;
  const steps = 60;

  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const y = evaluateRibbonY({
      u,
      x: u * width,
      baseY: 302,
      normLine: 0.5,
      phaseOffset: 1.2,
      t: 2.5,
      pointer,
      ripples: [{ x: 600, y: 300, age: 0.25, maxRadius: 700 }],
      cardResonance: 0.7,
    });
    if (prevY !== null) {
      maxJump = Math.max(maxJump, Math.abs(y - prevY));
    }
    prevY = y;
  }

  assert.ok(
    maxJump < 16,
    `Horizontal ribbon must stay smooth with no square cliffs, got maxJump=${maxJump.toFixed(2)}`
  );
});

test('fuseGyroAndAccelToTarget centers at neutral angle and shifts smoothly with tilt + acceleration', () => {
  const neutral = fuseGyroAndAccelToTarget({
    gamma: 0,
    beta: 45,
    neutralGamma: 0,
    neutralBeta: 45,
    accelX: 0,
    accelY: 0,
    width: 390,
    height: 844,
  });
  assert.equal(Math.round(neutral.targetX), 195);

  const tiltedRight = fuseGyroAndAccelToTarget({
    gamma: 24,
    beta: 60,
    neutralGamma: 0,
    neutralBeta: 45,
    accelX: 3.5,
    accelY: -2,
    width: 390,
    height: 844,
  });
  assert.ok(tiltedRight.targetX > neutral.targetX + 80);
  assert.ok(tiltedRight.targetY > neutral.targetY + 80);
  assert.ok(tiltedRight.targetX <= 390 * 0.9);
  assert.ok(tiltedRight.targetY <= 844 * 0.88);
});

test('shouldTriggerMotionRipple only triggers on crisp intentional acceleration impulses', () => {
  assert.equal(shouldTriggerMotionRipple(1.2, 0.8, 0.5), false);
  assert.equal(shouldTriggerMotionRipple(10, 6, 2), true);
});
