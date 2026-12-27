import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeApertureRowLayout,
  computePedestalGeometry,
  evalPedestalRelief,
  evalSilverInlayMask,
  evalTaperedRibHeight,
  INNER_SQUARE_RATIO,
} from './pedestalRelief';
import { computeFlatSafeRect, isRectInsideFlatZone, rectsOverlap } from './safeLayout';

test('computeApertureRowLayout produces BIG-small-small-BIG sizes stretched toward Q2 edges', () => {
  for (const [w, h] of [
    [1920, 1080],
    [1440, 900],
    [1366, 680],
    [1280, 620],
  ] as const) {
    const q2Flat = computeFlatSafeRect(w, h, 'q2', { top: 10, right: 10 });
    const layout = computeApertureRowLayout(q2Flat);

    assert.ok(layout.outerSize > layout.innerSize, `expected outer > inner at ${w}x${h}`);
    assert.ok(
      Math.abs(layout.innerSize / layout.outerSize - INNER_SQUARE_RATIO) < 0.03,
      `expected inner/outer ratio near ${INNER_SQUARE_RATIO}`
    );
    assert.ok(
      layout.rowWidth <= q2Flat.width,
      `row width (${layout.rowWidth}) must fit inside Q2 flat width (${q2Flat.width})`
    );
    assert.ok(
      layout.rowWidth / q2Flat.width >= 0.9,
      `expected rowWidth (${layout.rowWidth}) to stretch toward Q2 edges (${q2Flat.width}) at ${w}x${h}`
    );
    assert.ok(
      layout.outerSize + layout.pedestalZoneH <= q2Flat.height + 2,
      `row height + pedestal zone (${layout.outerSize + layout.pedestalZoneH}) must fit inside Q2 flat height (${q2Flat.height})`
    );
  }

  const q2Wide = computeFlatSafeRect(1920, 1080, 'q2', { top: 10, right: 10 });
  const wideLayout = computeApertureRowLayout(q2Wide);
  assert.ok(wideLayout.outerSize > 230, `expected stretched outerSize > 230 at 1920x1080, got ${wideLayout.outerSize}`);
});

test('computePedestalGeometry keeps pedestal inside Q2 flat zone and clear of square apertures', () => {
  const q2Flat = computeFlatSafeRect(1440, 900, 'q2', { top: 10, right: 10 });
  const layout = computeApertureRowLayout(q2Flat);
  const left = q2Flat.left + (q2Flat.width - layout.rowWidth) * 0.5;
  const top = q2Flat.top + (q2Flat.height - (layout.outerSize + layout.pedestalZoneH)) * 0.5;
  const rowRect = {
    left,
    top,
    right: left + layout.rowWidth,
    bottom: top + layout.outerSize,
    width: layout.rowWidth,
    height: layout.outerSize,
  };

  const geom = computePedestalGeometry({
    rowRect,
    q2FlatZone: q2Flat,
    clearanceFromSquaresPx: layout.clearancePx,
  });

  assert.equal(isRectInsideFlatZone(geom.bounds, q2Flat), true);
  // Central horizontal ridge top must never touch the bottom of the 4 squares
  const ridgeTopY = geom.spineY - geom.centerRadiusPx;
  assert.ok(
    ridgeTopY >= rowRect.bottom + 12,
    `expected ridge top (${ridgeTopY}) >= row bottom + 12 (${rowRect.bottom + 12})`
  );
  // Left & right forked tips must stay strictly outboard of the row's side edges if flaring upward
  const tipTopY = geom.spineY - geom.forkHalfSpreadY - geom.tipRadiusPx;
  if (tipTopY < rowRect.bottom) {
    assert.ok(geom.leftTipX < rowRect.left);
    assert.ok(geom.rightTipX > rowRect.right);
  }
  assert.equal(
    rectsOverlap(rowRect, {
      left: geom.leftForkX,
      top: ridgeTopY,
      right: geom.rightForkX,
      bottom: geom.spineY + geom.centerRadiusPx,
    }),
    false
  );
});

test('evalTaperedRibHeight has a broad rounded arch crown, tapers toward tip, and is 0 outside', () => {
  const center = evalTaperedRibHeight(50, 0, 0, 0, 100, 0, 16, 4, 1.0, 0.34);
  const quarterOffAxis = evalTaperedRibHeight(50, 4, 0, 0, 100, 0, 16, 4, 1.0, 0.34);
  const nearTip = evalTaperedRibHeight(96, 0, 0, 0, 100, 0, 16, 4, 1.0, 0.34);
  const outside = evalTaperedRibHeight(50, 17, 0, 0, 100, 0, 16, 4, 1.0, 0.34);

  assert.ok(quarterOffAxis >= 0.65 * center, `expected broad rounded crown, got ${quarterOffAxis}`);
  assert.ok(center > quarterOffAxis && quarterOffAxis > 0);
  assert.ok(center > nearTip && nearTip > 0);
  assert.equal(outside, 0);
});

test('evalPedestalRelief is symmetric and evalSilverInlayMask covers main body excluding forked edges', () => {
  const q2Flat = computeFlatSafeRect(1440, 900, 'q2', { top: 10, right: 10 });
  const layout = computeApertureRowLayout(q2Flat);
  const left = q2Flat.left + (q2Flat.width - layout.rowWidth) * 0.5;
  const top = q2Flat.top + (q2Flat.height - (layout.outerSize + layout.pedestalZoneH)) * 0.5;
  const rowRect = {
    left,
    top,
    right: left + layout.rowWidth,
    bottom: top + layout.outerSize,
    width: layout.rowWidth,
    height: layout.outerSize,
  };
  const geom = computePedestalGeometry({ rowRect, q2FlatZone: q2Flat });

  const center = evalPedestalRelief(geom.centerX, geom.spineY, geom);
  assert.ok(center >= 0.95, `expected strong central peak, got ${center}`);

  const leftFork = evalPedestalRelief(geom.leftForkX - 6, geom.spineY - 10, geom);
  const rightFork = evalPedestalRelief(geom.rightForkX + 6, geom.spineY - 10, geom);
  assert.ok(Math.abs(leftFork - rightFork) < 0.05);

  const farAway = evalPedestalRelief(geom.centerX, geom.bounds.top - 10, geom);
  assert.equal(farAway, 0);

  // Silver inlay runs across the central pedestal body but stops before the flared edges
  assert.ok(evalSilverInlayMask(geom.centerX, geom.spineY, geom) > 0.95);
  assert.ok(evalSilverInlayMask(geom.leftForkX + 12, geom.spineY, geom) > 0.95);
  assert.ok(evalSilverInlayMask(geom.rightForkX - 12, geom.spineY, geom) > 0.95);
  assert.equal(evalSilverInlayMask(geom.leftTipX, geom.spineY - geom.forkHalfSpreadY, geom), 0);
  assert.equal(evalSilverInlayMask(geom.rightTipX, geom.spineY + geom.forkHalfSpreadY, geom), 0);
  assert.equal(evalSilverInlayMask(geom.leftForkX - 8, geom.spineY, geom), 0);
  assert.equal(evalSilverInlayMask(geom.rightForkX + 8, geom.spineY, geom), 0);
});
