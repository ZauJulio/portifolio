export interface MasonryTileItem {
  index: number;
  column: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MasonryColumnLayout {
  column: number;
  x: number;
  width: number;
  totalHeight: number;
  items: MasonryTileItem[];
}

export interface MasonryTileLayout {
  items: MasonryTileItem[];
  columns: MasonryColumnLayout[];
  tileWidth: number;
  tileHeight: number;
  gap: number;
}

export interface VisibleInfiniteItem {
  key: string;
  itemIndex: number;
  tileX: number;
  tileY: number;
  worldX: number;
  worldY: number;
  width: number;
  height: number;
}

const FALLBACK_ASPECT_RATIOS = [1.5, 0.75, 1.3333, 0.6667, 1.5, 0.75];

/**
 * Deterministically interleaves portrait (< 0.98), standard (~4:3), and wide (3:2+) items
 * so adjacent columns and rows on the infinite board mix vertical and horizontal frames
 * into a dynamic museum mosaic instead of clustering by album orientation.
 */
export function interleaveMixedAspectRatios<T extends { aspectRatio: number }>(items: T[]): T[] {
  if (items.length <= 2) return items;

  const portraits: T[] = [];
  const standard: T[] = [];
  const wides: T[] = [];

  for (const item of items) {
    if (item.aspectRatio < 0.98) {
      portraits.push(item);
    } else if (item.aspectRatio <= 1.38) {
      standard.push(item);
    } else {
      wides.push(item);
    }
  }

  // If all photos share the same bucket (e.g., single-orientation album), keep original order
  const nonEmptyBuckets = [portraits, standard, wides].filter((b) => b.length > 0);
  if (nonEmptyBuckets.length <= 1) return items;

  // Cycle pattern: portrait -> wide -> standard -> portrait -> standard -> wide
  const result: T[] = [];
  const queues = [portraits, wides, standard];
  const pattern = [0, 1, 2, 0, 2, 1];
  let step = 0;

  while (result.length < items.length) {
    let picked = false;
    for (let offset = 0; offset < 3; offset++) {
      const qIdx = pattern[(step + offset) % pattern.length];
      const nextItem = queues[qIdx].shift();
      if (nextItem !== undefined) {
        result.push(nextItem);
        picked = true;
        break;
      }
    }
    if (!picked) break;
    step += 1;
  }

  return result;
}

/**
 * Builds a seamless per-column masonry tile using each photograph's authentic aspect ratio.
 * Each column tracks its own `totalHeight` (including the trailing gap) so vertical
 * repetition wraps independently per column with ZERO blank spacer gaps.
 */
export interface MasonryFrameChrome {
  horizontalPadding: number;
  verticalExtra: number;
}

export function buildMasonryTile(
  itemCount: number,
  columnCount = 6,
  colWidth = 264,
  gap = 18,
  aspectRatios?: number[],
  frameChrome?: MasonryFrameChrome,
): MasonryTileLayout {
  const safeCount = Math.max(0, itemCount);
  const safeCols = Math.max(1, columnCount);
  const colHeights = new Array<number>(safeCols).fill(0);
  const columnBuckets: MasonryTileItem[][] = Array.from({ length: safeCols }, () => []);
  const items: MasonryTileItem[] = [];
  const horizPad = Math.max(0, frameChrome?.horizontalPadding ?? 0);
  const vertExtra = Math.max(0, frameChrome?.verticalExtra ?? 0);
  const innerWidth = Math.max(48, colWidth - horizPad);

  for (let i = 0; i < safeCount; i++) {
    let targetCol = 0;
    for (let c = 1; c < safeCols; c++) {
      if (colHeights[c] < colHeights[targetCol]) {
        targetCol = c;
      }
    }

    const rawRatio = aspectRatios?.[i];
    const ratio =
      typeof rawRatio === "number" && Number.isFinite(rawRatio) && rawRatio > 0.25 && rawRatio < 4
        ? rawRatio
        : FALLBACK_ASPECT_RATIOS[i % FALLBACK_ASPECT_RATIOS.length];

    const photoHeight = Math.max(96, Math.round(innerWidth / ratio));
    const height = photoHeight + vertExtra;
    const x = targetCol * (colWidth + gap);
    const y = colHeights[targetCol];

    const item: MasonryTileItem = {
      index: i,
      column: targetCol,
      x,
      y,
      width: colWidth,
      height,
    };

    items.push(item);
    columnBuckets[targetCol].push(item);
    colHeights[targetCol] = y + height + gap;
  }

  const columns: MasonryColumnLayout[] = columnBuckets.map((colItems, colIndex) => {
    const rawHeight = colHeights[colIndex];
    const totalHeight = Math.max(rawHeight, colWidth + gap);
    return {
      column: colIndex,
      x: colIndex * (colWidth + gap),
      width: colWidth,
      totalHeight,
      items: colItems,
    };
  });

  const tileWidth = safeCols * (colWidth + gap);
  const tileHeight = Math.max(...columns.map((c) => c.totalHeight), 400);

  return { items, columns, tileWidth, tileHeight, gap };
}

export function positiveMod(value: number, mod: number): number {
  if (mod === 0) return 0;
  return ((value % mod) + mod) % mod;
}

export function clampZoom(zoom: number, min = 0.5, max = 1.65): number {
  return Math.min(max, Math.max(min, Number.isFinite(zoom) ? zoom : 1));
}

export interface VisibleWindowParams {
  layout: MasonryTileLayout;
  cameraX: number;
  cameraY: number;
  viewportWidth: number;
  viewportHeight: number;
  zoom: number;
  overscan?: number;
}

/**
 * Returns every photo instance intersecting the viewport across infinite X/Y tiling.
 * Each column wraps vertically on its exact `col.totalHeight`, guaranteeing uniform `gap`
 * spacing across every tile seam with zero spacer gaps.
 */
export function getVisibleInfiniteInstances({
  layout,
  cameraX,
  cameraY,
  viewportWidth,
  viewportHeight,
  zoom,
  overscan = 340,
}: VisibleWindowParams): VisibleInfiniteItem[] {
  if (layout.items.length === 0 || layout.tileWidth <= 0) {
    return [];
  }

  const safeZoom = Math.max(0.2, zoom);
  const halfW = viewportWidth / 2 / safeZoom;
  const halfH = viewportHeight / 2 / safeZoom;
  const pad = overscan / safeZoom;

  const worldLeft = cameraX - halfW - pad;
  const worldRight = cameraX + halfW + pad;
  const worldTop = cameraY - halfH - pad;
  const worldBottom = cameraY + halfH + pad;

  const minTx = Math.floor(worldLeft / layout.tileWidth);
  const maxTx = Math.floor(worldRight / layout.tileWidth);

  const visible: VisibleInfiniteItem[] = [];

  for (let tx = minTx; tx <= maxTx; tx++) {
    const tileOriginX = tx * layout.tileWidth;

    for (const col of layout.columns) {
      if (col.items.length === 0 || col.totalHeight <= 0) continue;

      const worldX = tileOriginX + col.x;
      if (worldX + col.width < worldLeft || worldX > worldRight) {
        continue;
      }

      const minTy = Math.floor(worldTop / col.totalHeight);
      const maxTy = Math.floor(worldBottom / col.totalHeight);

      for (let ty = minTy; ty <= maxTy; ty++) {
        const colOriginY = ty * col.totalHeight;
        for (const item of col.items) {
          const worldY = colOriginY + item.y;
          if (worldY + item.height < worldTop || worldY > worldBottom) {
            continue;
          }
          visible.push({
            key: `${tx}:${col.column}:${ty}:${item.index}`,
            itemIndex: item.index,
            tileX: tx,
            tileY: ty,
            worldX,
            worldY,
            width: item.width,
            height: item.height,
          });
        }
      }
    }
  }

  return visible;
}

export const BASE_PHOTO_SATURATION = 0.14;

/**
 * Returns the baseline saturation for a previously viewed photo based on recency rank.
 * Rank 0 (most recently clicked/viewed) returns 1.0 (100%).
 * Older viewed photos smoothly decay down toward the unviewed floor.
 */
export function computeViewedRecencySaturation(photoId: string, viewedOrder: string[]): number {
  const rank = viewedOrder.indexOf(photoId);
  if (rank === -1) return BASE_PHOTO_SATURATION;
  if (rank === 0) return 1.0;
  // Exponentially gentle decay from 100% (most recent) toward 26% (oldest viewed)
  const decayed = 1.0 - Math.min(rank, 10) * 0.075;
  return Math.max(0.26, Number(decayed.toFixed(3)));
}

export interface PhotoSaturationParams {
  photoId: string;
  viewedOrder: string[];
  centerX: number;
  centerY: number;
  focusX: number | null;
  focusY: number | null;
  radius: number;
}

/**
 * Computes effective CSS saturation [0.14..1.0] combining:
 * 1) Low-saturation ambient baseline
 * 2) Viewed-photo recency memory (most recent = 100%, older decays smoothly)
 * 3) Radial cursor / gyroscope fluid spotlight (radius expands while dragging)
 */
export function computePhotoSaturation({
  photoId,
  viewedOrder,
  centerX,
  centerY,
  focusX,
  focusY,
  radius,
}: PhotoSaturationParams): number {
  const viewedSat = computeViewedRecencySaturation(photoId, viewedOrder);

  if (focusX === null || focusY === null || radius <= 0) {
    return viewedSat;
  }

  const dx = centerX - focusX;
  const dy = centerY - focusY;
  const dist = Math.hypot(dx, dy);

  if (dist >= radius) {
    return viewedSat;
  }

  const t = Math.max(0, Math.min(1, 1 - dist / radius));
  // Smoothstep easing for an organic fluid radial transition
  const smooth = t * t * (3 - 2 * t);
  const spotlightSat = BASE_PHOTO_SATURATION + (1 - BASE_PHOTO_SATURATION) * smooth;

  return Math.min(1, Number(Math.max(viewedSat, spotlightSat).toFixed(3)));
}

/**
 * Inserts or promotes a photoId to index 0 (most recently viewed) without duplicates.
 */
export function recordViewedPhoto(viewedOrder: string[], photoId: string, maxItems = 48): string[] {
  const next = [photoId, ...viewedOrder.filter((id) => id !== photoId)];
  return next.slice(0, maxItems);
}

/**
 * Computes the smooth modular vertical pixel offset for an alternating idle column glide.
 * Even columns drift upward (-1) while odd columns drift downward (+1), wrapping seamlessly
 * on each column's exact `columnHeight` so the infinite mosaic never shows a gap or jump.
 */
export function computeAlternatingColumnDrift(
  elapsedSeconds: number,
  columnIndex: number,
  columnHeight: number,
  speedPxPerSec = 18,
): number {
  if (columnHeight <= 0 || !Number.isFinite(elapsedSeconds)) return 0;
  const direction = columnIndex % 2 === 0 ? -1 : 1;
  const distance = positiveMod(elapsedSeconds * speedPxPerSec, columnHeight);
  if (distance === 0) return 0;
  return direction < 0 ? -distance : distance;
}
