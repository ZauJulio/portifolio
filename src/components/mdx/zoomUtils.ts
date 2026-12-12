export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;
export const ZOOM_STEP = 0.5;

export interface Point2D {
  x: number;
  y: number;
}

export function clampZoom(scale: number): number {
  const clamped = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, scale));
  return Math.round(clamped * 100) / 100;
}

export function stepZoom(current: number, direction: 1 | -1): number {
  return clampZoom(current + direction * ZOOM_STEP);
}

export function wheelZoom(current: number, deltaY: number): number {
  const factor = deltaY < 0 ? 1.15 : 1 / 1.15;
  return clampZoom(current * factor);
}

/**
 * Clamps pan offsets proportionally to the current zoom level and viewport bounds
 * so a zoomed image can always be dragged to its edges without getting lost off-screen.
 */
export function clampPanOffset(
  offset: Point2D,
  scale: number,
  stageWidth: number,
  stageHeight: number,
): Point2D {
  if (scale <= MIN_ZOOM) {
    return { x: 0, y: 0 };
  }
  const maxX = Math.max(0, ((scale - 1) * stageWidth) / 2);
  const maxY = Math.max(0, ((scale - 1) * stageHeight) / 2);

  return {
    x: Math.min(maxX, Math.max(-maxX, offset.x)),
    y: Math.min(maxY, Math.max(-maxY, offset.y)),
  };
}

export function formatZoomPercent(scale: number): string {
  return `${Math.round(clampZoom(scale) * 100)}%`;
}
