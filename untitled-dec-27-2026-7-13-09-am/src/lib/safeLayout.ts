/**
 * Pure geometry helpers defining the flat-background placement boundary around the
 * 3D concave cross trough rendered by PbrBackdrop.tsx.
 *
 * In PbrBackdrop.tsx, `rampWidth = 46.0` CSS pixels from X = 50% and Y = 50%,
 * plus ~1-2px of finite-difference normal transition. Placing any text, form,
 * aperture, or UI object strictly >= FLAT_SURFACE_INSET_PX (50px) from the cross
 * centerlines guarantees 100% placement on the flat slab with zero intrusion
 * into the concave bevels.
 */

export const CROSS_BEVEL_WIDTH_PX = 46;
export const FLAT_SURFACE_INSET_PX = 50;

export type QuadrantId = 'q1' | 'q2' | 'q3' | 'q4';

export interface BoxRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface OuterMargins {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}

/**
 * Computes the flat-surface placement rectangle for a given desktop quadrant.
 */
export function computeFlatSafeRect(
  viewportW: number,
  viewportH: number,
  quadrant: QuadrantId,
  outer: OuterMargins = {}
): BoxRect {
  const halfW = viewportW * 0.5;
  const halfH = viewportH * 0.5;
  const inset = FLAT_SURFACE_INSET_PX;

  const outerTop = outer.top ?? 0;
  const outerRight = outer.right ?? 0;
  const outerBottom = outer.bottom ?? 0;
  const outerLeft = outer.left ?? 0;

  let left = 0;
  let top = 0;
  let right = 0;
  let bottom = 0;

  if (quadrant === 'q1') {
    left = outerLeft;
    top = outerTop;
    right = Math.max(left, halfW - inset);
    bottom = Math.max(top, halfH - inset);
  } else if (quadrant === 'q2') {
    left = halfW + inset;
    top = outerTop;
    right = Math.max(left, viewportW - outerRight);
    bottom = Math.max(top, halfH - inset);
  } else if (quadrant === 'q3') {
    left = outerLeft;
    top = halfH + inset;
    right = Math.max(left, halfW - inset);
    bottom = Math.max(top, viewportH - outerBottom);
  } else {
    left = halfW + inset;
    top = halfH + inset;
    right = Math.max(left, viewportW - outerRight);
    bottom = Math.max(top, viewportH - outerBottom);
  }

  return {
    left,
    top,
    right,
    bottom,
    width: Math.max(0, right - left),
    height: Math.max(0, bottom - top),
  };
}

/**
 * Checks that an element rect lies strictly inside the flat-surface safe zone
 * (with optional sub-pixel tolerance).
 */
export function isRectInsideFlatZone(
  rect: Pick<BoxRect, 'left' | 'top' | 'right' | 'bottom'>,
  flatZone: Pick<BoxRect, 'left' | 'top' | 'right' | 'bottom'>,
  tolerancePx = 0.5
): boolean {
  return (
    rect.left >= flatZone.left - tolerancePx &&
    rect.top >= flatZone.top - tolerancePx &&
    rect.right <= flatZone.right + tolerancePx &&
    rect.bottom <= flatZone.bottom + tolerancePx
  );
}

/**
 * Checks whether two 2D rectangles overlap by more than `epsilonPx`.
 */
export function rectsOverlap(
  a: Pick<BoxRect, 'left' | 'top' | 'right' | 'bottom'>,
  b: Pick<BoxRect, 'left' | 'top' | 'right' | 'bottom'>,
  epsilonPx = 0.5
): boolean {
  const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return overlapX > epsilonPx && overlapY > epsilonPx;
}
