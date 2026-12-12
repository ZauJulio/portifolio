export interface DerivedSpinePalette {
  bg: string;
  border: string;
  textColor: string;
  mutedText: string;
  ruleColor: string;
  ribShadow: string;
  cornerTint: string;
  isLight: boolean;
}

/**
 * Exact ImageMagick-sampled average colors of each book cover image in /public/covers/*.jpg
 * used as zero-flash initial colors before runtime canvas sampling resolves.
 */
export const PRECOMPUTED_BOOK_COVER_COLORS: Record<string, string> = {
  'harry-potter': '#661715',
  divergent: '#22100B',
  'the-hunger-games': '#F3DBB6',
  dracula: '#264B56',
  '1984': '#EBEFEF',
};

const sampledColorCache = new Map<string, string>();

export function clampByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(Number.isFinite(value) ? value : 0)));
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => clampByte(n).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace(/^#/, '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const parsed = Number.parseInt(full, 16);
  if (Number.isNaN(parsed)) return { r: 32, g: 32, b: 36 };
  return {
    r: (parsed >> 16) & 255,
    g: (parsed >> 8) & 255,
    b: parsed & 255,
  };
}

/**
 * WCAG 2.1 relative luminance [0..1] for choosing accessible spine typography automatically.
 */
export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const linearize = (channel: number) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

export function isLightColor(hex: string): boolean {
  return getRelativeLuminance(hex) > 0.42;
}

export function shiftHexBrightness(hex: string, delta: number): string {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHex(r + delta, g + delta, b + delta);
}

export function deriveSpinePaletteFromColor(averageHex: string): DerivedSpinePalette {
  const light = isLightColor(averageHex);
  const border = shiftHexBrightness(averageHex, light ? -38 : 34);

  return {
    bg: averageHex,
    border,
    textColor: light ? '#161513' : '#F5F3EE',
    mutedText: light ? 'rgba(22, 21, 19, 0.68)' : 'rgba(245, 243, 238, 0.72)',
    ruleColor: light ? 'rgba(163, 0, 0, 0.76)' : 'rgba(245, 243, 238, 0.46)',
    ribShadow: light ? 'rgba(20, 18, 16, 0.16)' : 'rgba(0, 0, 0, 0.42)',
    cornerTint: light ? 'rgba(22, 21, 19, 0.34)' : 'rgba(255, 255, 255, 0.34)',
    isLight: light,
  };
}

/**
 * Computes the true average RGB hex color of an image in the browser via an offscreen canvas.
 */
export function extractAverageCoverColor(src: string): Promise<string | null> {
  if (!src || typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  const cached = sampledColorCache.get(src);
  if (cached) return Promise.resolve(cached);

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';

    img.onload = () => {
      try {
        const size = 24;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const data = ctx.getImageData(0, 0, size, size).data;

        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let count = 0;

        for (let i = 0; i < data.length; i += 4) {
          const alpha = data[i + 3];
          if (alpha < 128) continue;
          rSum += data[i];
          gSum += data[i + 1];
          bSum += data[i + 2];
          count += 1;
        }

        if (count === 0) {
          resolve(null);
          return;
        }

        const hex = rgbToHex(rSum / count, gSum / count, bSum / count);
        sampledColorCache.set(src, hex);
        resolve(hex);
      } catch {
        resolve(null);
      }
    };

    img.onerror = () => resolve(null);
    img.src = src;
  });
}
