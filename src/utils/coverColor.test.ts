import test from 'node:test';
import assert from 'node:assert/strict';
import {
  deriveSpinePaletteFromColor,
  isLightColor,
  PRECOMPUTED_BOOK_COVER_COLORS,
  rgbToHex,
  shiftHexBrightness,
} from './coverColor';

test('rgbToHex and shiftHexBrightness clamp safely into valid #RRGGBB hex strings', () => {
  assert.equal(rgbToHex(102, 23, 21), '#661715');
  assert.equal(rgbToHex(300, -10, 15), '#FF000F');
  assert.equal(shiftHexBrightness('#202020', 16), '#303030');
  assert.equal(shiftHexBrightness('#FFFFFF', 30), '#FFFFFF');
});

test('deriveSpinePaletteFromColor selects dark ink for light covers and light ink for dark covers', () => {
  const lightBook = deriveSpinePaletteFromColor(PRECOMPUTED_BOOK_COVER_COLORS['the-hunger-games']);
  assert.equal(lightBook.isLight, true);
  assert.equal(lightBook.textColor, '#161513');
  assert.equal(lightBook.bg, '#F3DBB6');

  const iceBook = deriveSpinePaletteFromColor(PRECOMPUTED_BOOK_COVER_COLORS['1984']);
  assert.equal(iceBook.isLight, true);
  assert.equal(iceBook.textColor, '#161513');

  const darkBook = deriveSpinePaletteFromColor(PRECOMPUTED_BOOK_COVER_COLORS.dracula);
  assert.equal(darkBook.isLight, false);
  assert.equal(darkBook.textColor, '#F5F3EE');
  assert.equal(isLightColor(PRECOMPUTED_BOOK_COVER_COLORS['harry-potter']), false);
});
