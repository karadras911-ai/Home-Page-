import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeQuadMatrix3d,
  projectPoint,
  solveRectToQuadCoeffs,
  type Quad2D,
} from './homography.ts';

test('solveRectToQuadCoeffs maps all 4 rectangle corners accurately onto perspective quad', () => {
  const srcW = 420;
  const srcH = 250;
  const dst: Quad2D = [
    { x: 328, y: 150 },
    { x: 595, y: 205 },
    { x: 509, y: 300 },
    { x: 210, y: 222 },
  ];

  const coeffs = solveRectToQuadCoeffs(srcW, srcH, dst);

  const tl = projectPoint(coeffs, 0, 0);
  const tr = projectPoint(coeffs, srcW, 0);
  const br = projectPoint(coeffs, srcW, srcH);
  const bl = projectPoint(coeffs, 0, srcH);

  assert.ok(Math.abs(tl.x - dst[0].x) < 1e-4 && Math.abs(tl.y - dst[0].y) < 1e-4);
  assert.ok(Math.abs(tr.x - dst[1].x) < 1e-4 && Math.abs(tr.y - dst[1].y) < 1e-4);
  assert.ok(Math.abs(br.x - dst[2].x) < 1e-4 && Math.abs(br.y - dst[2].y) < 1e-4);
  assert.ok(Math.abs(bl.x - dst[3].x) < 1e-4 && Math.abs(bl.y - dst[3].y) < 1e-4);
});

test('computeQuadMatrix3d returns valid CSS matrix3d string with 16 numeric entries', () => {
  const normQuad: Quad2D = [
    { x: 0.41, y: 0.332 },
    { x: 0.744, y: 0.456 },
    { x: 0.636, y: 0.668 },
    { x: 0.262, y: 0.494 },
  ];

  const css = computeQuadMatrix3d(420, 250, normQuad, 800, 450);
  assert.ok(css.startsWith('matrix3d(') && css.endsWith(')'));
  const parts = css.slice(9, -1).split(',').map((s) => Number(s.trim()));
  assert.equal(parts.length, 16);
  assert.ok(parts.every((n) => Number.isFinite(n)));
});
