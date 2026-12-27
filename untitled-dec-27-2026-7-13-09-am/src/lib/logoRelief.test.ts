import test from 'node:test';
import assert from 'node:assert/strict';
import {
  boxBlurSeparable,
  buildCavityHeightfield,
  computeChamferDistance,
  extractAlphaMask,
  renderDebossedCavityLayer,
  renderRecessedInnerShadow,
  smoothstep01,
} from './logoRelief';

test('smoothstep01 clamps and interpolates endpoints accurately', () => {
  assert.equal(smoothstep01(-1), 0);
  assert.equal(smoothstep01(0), 0);
  assert.equal(smoothstep01(0.5), 0.5);
  assert.equal(smoothstep01(1), 1);
  assert.equal(smoothstep01(2), 1);
});

test('extractAlphaMask normalizes RGBA alpha channel into [0, 1]', () => {
  const rgba = new Uint8ClampedArray([
    10, 20, 30, 0,
    40, 50, 60, 127.5,
    70, 80, 90, 255,
  ]);
  const mask = extractAlphaMask(rgba, 3, 1);
  assert.equal(mask[0], 0);
  assert.ok(Math.abs(mask[1] - 0.5) < 0.02);
  assert.equal(mask[2], 1);
});

test('boxBlurSeparable preserves uniform field and softens sharp impulses', () => {
  const w = 11;
  const h = 11;
  const uniform = new Float32Array(w * h).fill(0.75);
  const blurredUniform = boxBlurSeparable(uniform, w, h, 2, 3);
  assert.ok(Math.abs(blurredUniform[5 * w + 5] - 0.75) < 0.001);

  const impulse = new Float32Array(w * h);
  impulse[5 * w + 5] = 1;
  const blurredImpulse = boxBlurSeparable(impulse, w, h, 2, 2);
  assert.ok(blurredImpulse[5 * w + 5] < 0.4);
  assert.ok(blurredImpulse[5 * w + 6] > 0.01);
});

test('computeChamferDistance yields 0 on hits and grows smoothly outward', () => {
  const w = 9;
  const h = 9;
  const mask = new Float32Array(w * h);
  mask[4 * w + 4] = 1;

  const dist = computeChamferDistance(mask, w, h, true);
  assert.equal(dist[4 * w + 4], 0);
  assert.equal(dist[4 * w + 5], 1);
  assert.ok(Math.abs(dist[5 * w + 5] - Math.SQRT2) < 0.001);
  assert.equal(dist[4 * w + 7], 3);
});

test('buildCavityHeightfield slopes from -1 inside glyph to 0 on flat platform', () => {
  const d = new Float32Array([0, 2.5, 5, 8]);
  const hf = buildCavityHeightfield(d, 5);
  assert.equal(hf[0], -1);
  assert.ok(hf[1] > -1 && hf[1] < 0);
  assert.equal(hf[2], 0);
  assert.equal(hf[3], 0);
});

test('renderDebossedCavityLayer produces smooth dark top-left shadow and brighter bottom-right reflex', () => {
  const w = 64;
  const h = 64;
  const mask = new Float32Array(w * h);
  for (let y = 20; y < 44; y++) {
    for (let x = 20; x < 44; x++) {
      mask[y * w + x] = 1;
    }
  }

  const rgba = renderDebossedCavityLayer(mask, w, h, { cavityBevelPx: 10, bevelStrength: 4 });

  const lum = (x: number, y: number) => {
    const o = (y * w + x) * 4;
    return rgba[o] + rgba[o + 1] + rgba[o + 2];
  };

  assert.ok(rgba[(15 * w + 32) * 4 + 3] > 80, 'top bevel wall should be visible');
  assert.ok(rgba[(48 * w + 32) * 4 + 3] > 80, 'bottom bevel wall should be visible');
  assert.ok(
    lum(32, 48) > lum(32, 15) + 40,
    `expected bottom wall (${lum(32, 48)}) to be brighter than top wall (${lum(32, 15)})`
  );
  assert.equal(rgba[(2 * w + 2) * 4 + 3], 0);
});

test('renderRecessedInnerShadow casts soft top-left overhang shadow inside glyph only', () => {
  const w = 48;
  const h = 48;
  const mask = new Float32Array(w * h);
  for (let y = 14; y < 34; y++) {
    for (let x = 14; x < 34; x++) {
      mask[y * w + x] = 1;
    }
  }

  const shadow = renderRecessedInnerShadow(mask, w, h, {
    shadowBlurPx: 3,
    shadowOffsetX: 4,
    shadowOffsetY: 4,
  });
  // Exterior stays completely transparent
  assert.equal(shadow[(2 * w + 2) * 4 + 3], 0);
  // Top-left interior receives overhang shadow
  assert.ok(shadow[(15 * w + 24) * 4 + 3] > 20);
  // Far interior is significantly lighter than top edge
  assert.ok(shadow[(15 * w + 24) * 4 + 3] > shadow[(26 * w + 26) * 4 + 3]);
});
