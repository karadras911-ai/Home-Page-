import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeParallaxAngles,
  computeStudioCameraZ,
  createAnodizedRoughnessBuffer,
  createPaperFiberBumpBuffer,
  evalScanBeamState,
  SCANNER_3D_SPEC,
} from './threeScannerMath';

test('SCANNER_3D_SPEC enforces nested hierarchy: recess > pedestal > scanner > glass > hud', () => {
  const s = SCANNER_3D_SPEC;
  assert.ok(s.recessW > s.pedestalW && s.recessH > s.pedestalH);
  assert.ok(s.pedestalW > s.scannerOuterW && s.pedestalH > s.scannerOuterH);
  assert.ok(s.scannerOuterW > s.scannerInnerW && s.scannerOuterH > s.scannerInnerH);
  assert.ok(s.scannerInnerW >= s.glassW && s.glassW > s.hudW);
  assert.equal(s.bevelSegments, 8);
});

test('computeStudioCameraZ frames the full recess safely on desktop and narrow mobile aspects', () => {
  const desktopZ = computeStudioCameraZ(640 / 330);
  const mobileZ = computeStudioCameraZ(340 / 260);
  assert.ok(desktopZ > 6 && desktopZ < 14);
  assert.ok(mobileZ >= desktopZ, 'narrower mobile aspect backs camera slightly to prevent clipping');
});

test('computeParallaxAngles bounds tilt strictly within ±1.5 degrees', () => {
  const maxRad = (1.5 * Math.PI) / 180;
  const center = computeParallaxAngles(0, 0);
  assert.equal(center.yawRad, 0);
  assert.equal(center.pitchRad, 0);

  const extreme = computeParallaxAngles(4.2, -3.5);
  assert.ok(Math.abs(extreme.yawRad - maxRad) < 1e-7);
  assert.ok(Math.abs(extreme.pitchRad - maxRad) < 1e-7);
});

test('evalScanBeamState sweeps cleanly left-to-right and back over 8s cycle', () => {
  const start = evalScanBeamState(0);
  const midRight = evalScanBeamState(3.4);
  const midReturn = evalScanBeamState(5.4);
  const end = evalScanBeamState(7.99);

  assert.equal(start.progress, 0);
  assert.ok(midRight.progress > 0.95 && midRight.opacity > 0.3);
  assert.ok(midReturn.progress > 0.05 && midReturn.progress < 0.95);
  assert.equal(end.progress, 0);
  assert.ok(end.opacity < 0.2);
});

test('procedural roughness and paper-fiber bump buffers produce valid grayscale RGBA data', () => {
  const rough = createAnodizedRoughnessBuffer(64);
  const bump = createPaperFiberBumpBuffer(64);

  assert.equal(rough.length, 64 * 64 * 4);
  assert.equal(bump.length, 64 * 64 * 4);

  let roughMin = 255;
  let roughMax = 0;
  let bumpMin = 255;
  let bumpMax = 0;

  for (let i = 0; i < 64 * 64; i++) {
    const o = i * 4;
    assert.equal(rough[o], rough[o + 1]);
    assert.equal(rough[o + 1], rough[o + 2]);
    assert.equal(rough[o + 3], 255);
    roughMin = Math.min(roughMin, rough[o]);
    roughMax = Math.max(roughMax, rough[o]);

    assert.equal(bump[o], bump[o + 1]);
    assert.equal(bump[o + 1], bump[o + 2]);
    assert.equal(bump[o + 3], 255);
    bumpMin = Math.min(bumpMin, bump[o]);
    bumpMax = Math.max(bumpMax, bump[o]);
  }

  assert.ok(roughMax - roughMin > 20, 'anodized roughness map has real micro-grain variance');
  assert.ok(bumpMax - bumpMin > 15, 'paper fiber bump map has subtle organic variance');
});
