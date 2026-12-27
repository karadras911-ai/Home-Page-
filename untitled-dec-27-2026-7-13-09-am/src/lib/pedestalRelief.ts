/**
 * Pure geometry and 3D Signed Distance Field (SDF) math for the convex,
 * subtly textured anodized oval pedestal ridge ("доп горка") and its
 * symmetrically forked, tapering blade-ribs positioned cleanly beneath
 * Q2's BIG-small-small-BIG horizontal aperture row.
 */

import type { BoxRect } from './safeLayout';

export interface PedestalGeometry {
  /** Center X in CSS pixels */
  centerX: number;
  /** Spine center Y in CSS pixels */
  spineY: number;
  /** Left fork junction X (where the horizontal oval ridge splits into upper/lower blades) */
  leftForkX: number;
  /** Right fork junction X */
  rightForkX: number;
  /** Outer left tip X of both left blade-ribs */
  leftTipX: number;
  /** Outer right tip X of both right blade-ribs */
  rightTipX: number;
  /** Vertical offset from spineY to the upper and lower blade-rib tips */
  forkHalfSpreadY: number;
  /** Half-height (skirt width) of the central oval convex ridge */
  centerRadiusPx: number;
  /** Half-height at the fork junctions */
  forkRadiusPx: number;
  /** Half-width at the sharp needle-thin outer blade tips */
  tipRadiusPx: number;
  /** Bounding box of the entire pedestal relief in CSS pixels */
  bounds: BoxRect;
}

export interface PedestalComputeOptions {
  /** Bounding box of the 4-square horizontal row in CSS pixels */
  rowRect: Pick<BoxRect, 'left' | 'top' | 'right' | 'bottom' | 'width' | 'height'>;
  /** Q2 flat safe-area bounds to prevent touching the 46px concave cross bevel */
  q2FlatZone: Pick<BoxRect, 'left' | 'top' | 'right' | 'bottom'>;
  /** Desired vertical clearance between the bottom of the 4 squares and the top edge of the horizontal ridge */
  clearanceFromSquaresPx?: number;
}

export interface ApertureRowLayout {
  outerSize: number;
  innerSize: number;
  gap: number;
  rowWidth: number;
  pedestalZoneH: number;
  clearancePx: number;
}

export const INNER_SQUARE_RATIO = 0.66;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Computes exact desktop pixel sizes for the BIG - small - small - BIG horizontal
 * aperture row so all 4 squares sit as large and close together as possible inside
 * Q2's flat slab while leaving clean space below for the convex pedestal and
 * lateral clearance for its flared blade-ribs.
 */
export function computeApertureRowLayout(
  q2FlatZone: Pick<BoxRect, 'width' | 'height'>
): ApertureRowLayout {
  const gap = clamp(Math.round(q2FlatZone.width * 0.01), 6, 10);
  const sideReserve = 14; // Room on each side for wider 3D forked pedestal ends inside Q2 flat zone
  const availW = Math.max(240, q2FlatZone.width - sideReserve * 2);

  const isCompactH = q2FlatZone.height < 305;
  const pedestalZoneH = isCompactH ? 72 : 88;
  const clearancePx = isCompactH ? 16 : 20;
  const availH = Math.max(120, q2FlatZone.height - pedestalZoneH);

  const widthFactor = 2 + 2 * INNER_SQUARE_RATIO; // 3.32
  const maxByWidth = (availW - 3 * gap) / widthFactor;
  const outerSize = Math.floor(clamp(Math.min(availH, maxByWidth), 116, 360));
  const innerSize = Math.floor(outerSize * INNER_SQUARE_RATIO);
  const rowWidth = outerSize * 2 + innerSize * 2 + 3 * gap;

  return {
    outerSize,
    innerSize,
    gap,
    rowWidth,
    pedestalZoneH,
    clearancePx,
  };
}

/**
 * Computes exact CSS-pixel coordinates for the volumetric rounded convex 3D pedestal
 * and its symmetrically forked left/right ends so that:
 * 1. The horizontal bar sits cleanly below the 4-square row without ever touching the apertures.
 * 2. Both the rounded bar and the flared 3D ends stay strictly inside Q2's flat safe zone.
 * 3. Fork junctions sit slightly inward from the outer tips so a silver inlay stops cleanly before the edges.
 */
export function computePedestalGeometry({
  rowRect,
  q2FlatZone,
  clearanceFromSquaresPx = 20,
}: PedestalComputeOptions): PedestalGeometry {
  const centerX = (rowRect.left + rowRect.right) * 0.5;
  const availableBelow = Math.max(36, q2FlatZone.bottom - rowRect.bottom);

  // Fuller, thicker, more convex 3D rounded molding cross-section
  const centerRadiusPx = clamp(Math.round(availableBelow * 0.24), 16, 26);
  const forkRadiusPx = Math.round(centerRadiusPx * 0.78 * 10) / 10; // ~12.5-20.3px
  const tipRadiusPx = 6.2;

  // Gap between square bottom and the top edge of the rounded pedestal (scales cleanly with available height)
  const minClearance = clamp(
    Math.round(Math.max(clearanceFromSquaresPx, availableBelow * 0.24)),
    14,
    34
  );
  const idealSpineY = rowRect.bottom + minClearance + centerRadiusPx;

  // Symmetric 3D flared fork ends staying strictly clear below the stretched outer squares
  const maxHalfSpreadDown = Math.max(16, q2FlatZone.bottom - idealSpineY - tipRadiusPx - 2);
  const maxHalfSpreadUp = Math.max(16, minClearance + centerRadiusPx - tipRadiusPx - 8);
  const forkHalfSpreadY = clamp(
    Math.round(Math.min(maxHalfSpreadDown, maxHalfSpreadUp, 38)),
    16,
    38
  );

  // Guarantee the entire forked relief stays strictly inside q2FlatZone vertically
  const vertHalfExtent = Math.max(centerRadiusPx, forkHalfSpreadY + tipRadiusPx) + 2;
  const minSpineY = rowRect.bottom + Math.max(10, Math.round(minClearance * 0.72)) + centerRadiusPx;
  const maxSpineY = Math.floor(q2FlatZone.bottom - vertHalfExtent);
  const spineY = clamp(
    Math.round(idealSpineY),
    Math.min(minSpineY, maxSpineY),
    Math.max(minSpineY, maxSpineY)
  );

  // Wider horizontal span reaching out past the stretched 4-square row into the flared 3D ends
  const edgePad = tipRadiusPx + 2;
  const maxLeftRoom = Math.max(0, rowRect.left - (q2FlatZone.left + edgePad));
  const maxRightRoom = Math.max(0, q2FlatZone.right - edgePad - rowRect.right);
  const outerReach = clamp(Math.min(maxLeftRoom, maxRightRoom, 16), 2, 16);

  const forkArmDx = clamp(Math.round(forkHalfSpreadY * 0.65), 16, 26);

  const leftTipX = Math.max(q2FlatZone.left + edgePad, rowRect.left - outerReach);
  const rightTipX = Math.min(q2FlatZone.right - edgePad, rowRect.right + outerReach);
  const leftForkX = Math.min(centerX - 60, leftTipX + forkArmDx);
  const rightForkX = Math.max(centerX + 60, rightTipX - forkArmDx);

  const top = spineY - vertHalfExtent;
  const bottom = spineY + vertHalfExtent;
  const left = leftTipX - edgePad;
  const right = rightTipX + edgePad;

  return {
    centerX,
    spineY,
    leftForkX,
    rightForkX,
    leftTipX,
    rightTipX,
    forkHalfSpreadY,
    centerRadiusPx,
    forkRadiusPx,
    tipRadiusPx,
    bounds: {
      left,
      top,
      right,
      bottom,
      width: Math.max(0, right - left),
      height: Math.max(0, bottom - top),
    },
  };
}

function smax(a: number, b: number, k = 0.14): number {
  const keff = Math.min(k, Math.max(0, Math.min(a, b) * 2));
  if (keff <= 1e-6) return Math.max(a, b);
  const h = clamp(0.5 + (0.5 * (b - a)) / keff, 0, 1);
  return a + (b - a) * h + keff * h * (1 - h);
}

/**
 * Evaluates normalized height [0..1] of a smooth, rounded convex capsule molding
 * from A (radius rA, height hA) to B (radius rB, height hB).
 * Uses a broad rounded-arch profile (`smoothstep(0, 1, 1 - u^2)`) with a full
 * cylindrical crown and zero-slope fillet into the flat background slab.
 */
export function evalTaperedRibHeight(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  rA: number,
  rB: number,
  hA: number,
  hB: number
): number {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const baLenSq = bax * bax + bay * bay;
  if (baLenSq <= 1e-6) return 0;

  const t = clamp((pax * bax + pay * bay) / baLenSq, 0, 1);
  const dx = pax - bax * t;
  const dy = pay - bay * t;
  const dist = Math.hypot(dx, dy);

  const radius = rA + (rB - rA) * t;
  if (dist >= radius) return 0;

  const u = dist / Math.max(radius, 0.001);
  const q = clamp(1 - u * u, 0, 1);
  const dome = q * q * (3 - 2 * q);
  const amp = hA + (hB - hA) * t;
  return amp * dome;
}

/**
 * Evaluates normalized convex relief height [0..1] at CSS pixel (px, py)
 * across the central rounded bar and the 4 smoothly blended 3D forked ends.
 */
export function evalPedestalRelief(px: number, py: number, geom: PedestalGeometry): number {
  const {
    centerX,
    spineY,
    leftForkX,
    rightForkX,
    leftTipX,
    rightTipX,
    forkHalfSpreadY,
    centerRadiusPx,
    forkRadiusPx,
    tipRadiusPx,
  } = geom;

  const hSpineL = evalTaperedRibHeight(
    px,
    py,
    centerX,
    spineY,
    leftForkX,
    spineY,
    centerRadiusPx,
    forkRadiusPx,
    1.0,
    0.92
  );
  const hSpineR = evalTaperedRibHeight(
    px,
    py,
    centerX,
    spineY,
    rightForkX,
    spineY,
    centerRadiusPx,
    forkRadiusPx,
    1.0,
    0.92
  );

  const hLeftUp = evalTaperedRibHeight(
    px,
    py,
    leftForkX,
    spineY,
    leftTipX,
    spineY - forkHalfSpreadY,
    forkRadiusPx,
    tipRadiusPx,
    0.9,
    0.52
  );
  const hLeftDown = evalTaperedRibHeight(
    px,
    py,
    leftForkX,
    spineY,
    leftTipX,
    spineY + forkHalfSpreadY,
    forkRadiusPx,
    tipRadiusPx,
    0.9,
    0.52
  );

  const hRightUp = evalTaperedRibHeight(
    px,
    py,
    rightForkX,
    spineY,
    rightTipX,
    spineY - forkHalfSpreadY,
    forkRadiusPx,
    tipRadiusPx,
    0.9,
    0.52
  );
  const hRightDown = evalTaperedRibHeight(
    px,
    py,
    rightForkX,
    spineY,
    rightTipX,
    spineY + forkHalfSpreadY,
    forkRadiusPx,
    tipRadiusPx,
    0.9,
    0.52
  );

  const spine = Math.max(hSpineL, hSpineR);
  const leftArms = smax(hLeftUp, hLeftDown, 0.12);
  const rightArms = smax(hRightUp, hRightDown, 0.12);
  return clamp(smax(spine, smax(leftArms, rightArms, 0.05), 0.14), 0, 1.05);
}

/**
 * Evaluates the brushed silver metallic inlay mask [0..1] along the main central
 * pedestal bar, stopping strictly before the forked left/right edges.
 */
export function evalSilverInlayMask(px: number, py: number, geom: PedestalGeometry): number {
  const startX = geom.leftForkX + 3;
  const endX = geom.rightForkX - 3;
  if (endX <= startX) return 0;

  const clampedX = clamp(px, startX, endX);
  const dist = Math.hypot(px - clampedX, py - geom.spineY);
  const silverRad = clamp(geom.centerRadiusPx * 0.18, 3.2, 4.6);
  return 1 - smoothstep(silverRad - 0.75, silverRad + 0.15, dist);
}
