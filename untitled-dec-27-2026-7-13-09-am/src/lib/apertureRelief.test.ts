import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evalApertureHeight,
  renderApertureReliefRgba,
  sdRoundedBox,
  smoothstep01,
} from './apertureRelief';

test('smoothstep01 clamps and interpolates cleanly', () => {
  assert.equal(smoothstep01(-1), 0);
  assert.equal(smoothstep01(0), 0);
  assert.equal(smoothstep01(0.5), 0.5);
  assert.equal(smoothstep01(1), 1);
  assert.equal(smoothstep01(2), 1);
});

test('sdRoundedBox is negative inside, 0 on boundary, positive outside', () => {
  assert.ok(sdRoundedBox(0, 0, 50, 50, 10) < -40);
  assert.equal(sdRoundedBox(50, 0, 50, 50, 10), 0);
  assert.ok(sdRoundedBox(60, 0, 50, 50, 10) > 9);
});

test('evalApertureHeight slopes from -1 inside cutout to 0 on outer flat slab', () => {
  assert.equal(evalApertureHeight(-5, 24, 10), -1);
  const mid = evalApertureHeight(12, 24, 10);
  assert.ok(mid > -1 && mid < 0);
  assert.equal(evalApertureHeight(35, 24, 10), 0);
});

test('renderApertureReliefRgba produces brighter sunlit bottom-right wall, transparent center, and directional top-left cast shadow', () => {
  const size = 160;
  const bevel = 14;
  const margin = 6;
  const innerHalf = size * 0.5 - margin - bevel; // 60
  const { data } = renderApertureReliefRgba({
    size,
    bevelWidthPx: bevel,
    outerMarginPx: margin,
    innerRadiusPx: 10,
    shadowReachPx: 24,
  });

  const pxAt = (x: number, y: number) => {
    const i = (y * size + x) * 4;
    return { r: data[i], g: data[i + 1], b: data[i + 2], a: data[i + 3] };
  };

  // Center of recessed viewport must be completely clear (transparent)
  const center = pxAt(size / 2, size / 2);
  assert.equal(center.a, 0);

  // Outer slab corner must be transparent
  const corner = pxAt(0, 0);
  assert.equal(corner.a, 0);

  // Bottom wall (lit by top-left key light) must be brighter than top wall (in shadow)
  const topWallY = Math.round(size / 2 - innerHalf - bevel * 0.65);
  const bottomWallY = Math.round(size / 2 + innerHalf + bevel * 0.65);
  const topWall = pxAt(size / 2, topWallY);
  const bottomWall = pxAt(size / 2, bottomWallY);
  assert.ok(bottomWall.b > topWall.b + 25, `expected bottomWall (${bottomWall.b}) > topWall (${topWall.b})`);

  // Inside top-left cast shadow must be darker/higher alpha than inside bottom-right
  const insideTop = pxAt(size / 2, Math.round(size / 2 - innerHalf + 4));
  const insideBottom = pxAt(size / 2, Math.round(size / 2 + innerHalf - 16));
  assert.ok(insideTop.a > insideBottom.a + 80, `expected top cast shadow alpha (${insideTop.a}) > bottom (${insideBottom.a})`);
});
