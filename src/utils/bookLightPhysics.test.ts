import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCylindricalSpineLightGradient,
  computeDirectionalCastShadow,
  evaluateBookSurfaceLighting,
  schlickFresnel,
} from './bookLightPhysics';

test('schlickFresnel increases monotonically toward grazing viewing angles', () => {
  const headOn = schlickFresnel(1.0, 0.04);
  const midAngle = schlickFresnel(0.5, 0.04);
  const grazing = schlickFresnel(0.05, 0.04);

  assert.equal(Number(headOn.toFixed(3)), 0.04);
  assert.ok(midAngle > headOn);
  assert.ok(grazing > midAngle && grazing > 0.7);
});

test('evaluateBookSurfaceLighting yields stronger diffuse and specular when normal faces key light', () => {
  const lit = evaluateBookSurfaceLighting({
    normal: { x: 0.4, y: 0.2, z: 0.9 },
    surfacePos: { x: 0, y: 0, z: 0 },
    lightPos: { x: 0.8, y: 0.4, z: 1.8 },
    roughness: 0.35,
  });

  const away = evaluateBookSurfaceLighting({
    normal: { x: -0.95, y: 0, z: 0.1 },
    surfacePos: { x: 0, y: 0, z: 0 },
    lightPos: { x: 1.5, y: 0.4, z: 0.6 },
    roughness: 0.35,
  });

  assert.ok(lit.diffuse > away.diffuse);
  assert.ok(lit.specular >= away.specular);
  assert.ok(lit.diffuse <= 1 && lit.specular <= 1);
});

test('computeDirectionalCastShadow projects shadow opposite the key light and softens when lifted', () => {
  const lightLeft = computeDirectionalCastShadow({
    lightX: -0.8,
    lightY: -0.4,
    itemX: 0,
    elevation: 0,
  });
  const lightRight = computeDirectionalCastShadow({
    lightX: 0.8,
    lightY: -0.4,
    itemX: 0,
    elevation: 0,
  });
  const lifted = computeDirectionalCastShadow({
    lightX: -0.8,
    lightY: -0.4,
    itemX: 0,
    elevation: 1,
  });

  assert.ok(lightLeft.offsetX > 0, 'Light on left should cast shadow to the right');
  assert.ok(lightRight.offsetX < 0, 'Light on right should cast shadow to the left');
  assert.ok(lifted.blur > lightLeft.blur, 'Elevated book should cast softer penumbra');
  assert.ok(lifted.offsetY > lightLeft.offsetY, 'Elevated book should project shadow further down');
});

test('buildCylindricalSpineLightGradient outputs valid CSS linear-gradient for vertical and horizontal spines', () => {
  const vert = buildCylindricalSpineLightGradient({
    orientation: 'vertical',
    lightX: -0.5,
    lightY: -0.6,
    itemX: 0.2,
  });
  const horiz = buildCylindricalSpineLightGradient({
    orientation: 'horizontal',
    lightX: 0.4,
    lightY: -0.3,
    itemX: 0,
    itemY: 0.2,
  });

  const rotatedHoriz = buildCylindricalSpineLightGradient({
    orientation: 'horizontal',
    lightX: -0.58,
    lightY: -0.82,
    itemX: 0,
    itemY: -0.2,
    gradientAngleDeg: 162,
  });

  assert.ok(vert.startsWith('linear-gradient(90deg,'));
  assert.ok(horiz.startsWith('linear-gradient(180deg,'));
  assert.ok(rotatedHoriz.startsWith('linear-gradient(162deg,'));
  assert.ok(vert.includes('0%') && vert.includes('100%'));
});
