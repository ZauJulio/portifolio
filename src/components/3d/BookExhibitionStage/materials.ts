export interface StudioLightPosition {
  /** Normalized horizontal position: -1 (left) to +1 (right). Fixed at 0 (top-center). */
  x: number;
  /** Normalized vertical position: -1 (top) to +1 (bottom). Fixed at -0.82 (top-center). */
  y: number;
}

/**
 * Fixed studio key light positioned at top-center.
 */
export const DEFAULT_STUDIO_LIGHT: StudioLightPosition = {
  x: 0,
  y: -0.82,
};

export function clampStudioLight(raw: StudioLightPosition): StudioLightPosition {
  return {
    x: Number(Math.max(-0.92, Math.min(0.92, raw.x)).toFixed(3)),
    y: Number(Math.max(-0.88, Math.min(0.45, raw.y)).toFixed(3)),
  };
}

export function studioLightToPercent(light: StudioLightPosition): {
  leftPct: number;
  topPct: number;
} {
  const clamped = clampStudioLight(light);
  return {
    leftPct: Number((50 + clamped.x * 46).toFixed(2)),
    topPct: Number((50 + clamped.y * 44).toFixed(2)),
  };
}

export interface BookshelfShadowRig {
  /** Specular sheen hotspot percentage along geometric shelf ledges (0..100) */
  plankSpecularPct: number;
  /** Grounded cast shadow horizontal direction & length beneath standing books */
  bookSurfaceShadowOffsetX: number;
}

/**
 * Computes clean directional lighting and shadow offsets for the geometric shelf and standing books.
 */
export function computeBookshelfShadowRig(light: StudioLightPosition): BookshelfShadowRig {
  const clamped = clampStudioLight(light);
  return {
    plankSpecularPct: Math.round(50 + clamped.x * 38),
    bookSurfaceShadowOffsetX: Math.round(-clamped.x * 20),
  };
}
