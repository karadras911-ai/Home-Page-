/**
 * Pure 2D projective homography solver producing column-major CSS `matrix3d(...)`
 * transforms to map a flat HTML/SVG plane seamlessly onto any 4-corner perspective
 * surface (such as the angled glass bed of the 3D violet scanner platform).
 */

export interface Point2D {
  x: number;
  y: number;
}

export type Quad2D = [Point2D, Point2D, Point2D, Point2D];

/**
 * Solves an 8x8 linear system A*x = b via Gaussian elimination with partial pivoting.
 */
function solveLinear8(A: number[][], b: number[]): number[] {
  const n = 8;
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxAbs = Math.abs(M[col][col]);
    for (let row = col + 1; row < n; row++) {
      const val = Math.abs(M[row][col]);
      if (val > maxAbs) {
        maxAbs = val;
        pivotRow = row;
      }
    }

    if (maxAbs < 1e-10) {
      return [1, 0, 0, 0, 1, 0, 0, 0];
    }

    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }

    const pivot = M[col][col];
    for (let j = col; j <= n; j++) {
      M[col][j] /= pivot;
    }

    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = M[row][col];
      if (factor === 0) continue;
      for (let j = col; j <= n; j++) {
        M[row][j] -= factor * M[col][j];
      }
    }
  }

  return M.map((row) => row[n]);
}

/**
 * Computes the 8 projective coefficients [a, b, c, d, e, f, g, h] mapping
 * the source rectangle [(0,0), (srcW,0), (srcW,srcH), (0,srcH)]
 * onto destination quad [TL, TR, BR, BL].
 */
export function solveRectToQuadCoeffs(
  srcW: number,
  srcH: number,
  dst: Quad2D
): [number, number, number, number, number, number, number, number] {
  const src: Quad2D = [
    { x: 0, y: 0 },
    { x: srcW, y: 0 },
    { x: srcW, y: srcH },
    { x: 0, y: srcH },
  ];

  const A: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < 4; i++) {
    const u = src[i].x;
    const v = src[i].y;
    const x = dst[i].x;
    const y = dst[i].y;

    A.push([u, v, 1, 0, 0, 0, -x * u, -x * v]);
    b.push(x);

    A.push([0, 0, 0, u, v, 1, -y * u, -y * v]);
    b.push(y);
  }

  const sol = solveLinear8(A, b);
  return [sol[0], sol[1], sol[2], sol[3], sol[4], sol[5], sol[6], sol[7]];
}

/**
 * Projects a point (u, v) in source plane space through the projective coefficients.
 */
export function projectPoint(
  coeffs: readonly [number, number, number, number, number, number, number, number],
  u: number,
  v: number
): Point2D {
  const [a, b, c, d, e, f, g, h] = coeffs;
  const w = g * u + h * v + 1;
  return {
    x: (a * u + b * v + c) / w,
    y: (d * u + e * v + f) / w,
  };
}

/**
 * Converts source rectangle (srcW x srcH) + normalized quad coordinates ([0..1] of container)
 * and actual container dimensions (containerW x containerH) into a CSS `matrix3d(...)` string.
 */
export function computeQuadMatrix3d(
  srcW: number,
  srcH: number,
  normalizedQuad: Quad2D,
  containerW: number,
  containerH: number
): string {
  const dst: Quad2D = [
    { x: normalizedQuad[0].x * containerW, y: normalizedQuad[0].y * containerH },
    { x: normalizedQuad[1].x * containerW, y: normalizedQuad[1].y * containerH },
    { x: normalizedQuad[2].x * containerW, y: normalizedQuad[2].y * containerH },
    { x: normalizedQuad[3].x * containerW, y: normalizedQuad[3].y * containerH },
  ];

  const [a, b, c, d, e, f, g, h] = solveRectToQuadCoeffs(srcW, srcH, dst);

  // Column-major 4x4 CSS matrix3d
  const vals = [
    a, d, 0, g,
    b, e, 0, h,
    0, 0, 1, 0,
    c, f, 0, 1,
  ].map((n) => (Math.abs(n) < 1e-10 ? '0' : n.toFixed(8)));

  return `matrix3d(${vals.join(', ')})`;
}
