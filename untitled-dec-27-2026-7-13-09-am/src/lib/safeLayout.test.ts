import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CROSS_BEVEL_WIDTH_PX,
  FLAT_SURFACE_INSET_PX,
  computeFlatSafeRect,
  isRectInsideFlatZone,
  rectsOverlap,
} from './safeLayout';

test('flat surface inset strictly clears the 46px concave cross bevel', () => {
  assert.ok(FLAT_SURFACE_INSET_PX > CROSS_BEVEL_WIDTH_PX);
});

test('computeFlatSafeRect leaves >= 50px clearance from cross centerlines in all 4 quadrants', () => {
  const w = 1440;
  const h = 900;
  const q1 = computeFlatSafeRect(w, h, 'q1');
  const q2 = computeFlatSafeRect(w, h, 'q2');
  const q3 = computeFlatSafeRect(w, h, 'q3');
  const q4 = computeFlatSafeRect(w, h, 'q4');

  assert.equal(q1.right, 720 - FLAT_SURFACE_INSET_PX);
  assert.equal(q1.bottom, 450 - FLAT_SURFACE_INSET_PX);

  assert.equal(q2.left, 720 + FLAT_SURFACE_INSET_PX);
  assert.equal(q2.bottom, 450 - FLAT_SURFACE_INSET_PX);

  assert.equal(q3.right, 720 - FLAT_SURFACE_INSET_PX);
  assert.equal(q3.top, 450 + FLAT_SURFACE_INSET_PX);

  assert.equal(q4.left, 720 + FLAT_SURFACE_INSET_PX);
  assert.equal(q4.top, 450 + FLAT_SURFACE_INSET_PX);
});

test('isRectInsideFlatZone rejects rects touching the bevel and accepts flat rects', () => {
  const q2Flat = computeFlatSafeRect(1440, 900, 'q2', { top: 28, right: 32 });
  assert.equal(
    isRectInsideFlatZone({ left: 740, top: 40, right: 900, bottom: 200 }, q2Flat),
    false
  );
  assert.equal(
    isRectInsideFlatZone({ left: 775, top: 40, right: 935, bottom: 410 }, q2Flat),
    false
  );
  assert.equal(
    isRectInsideFlatZone({ left: 770, top: 28, right: 940, bottom: 200 }, q2Flat),
    true
  );
});

test('rectsOverlap detects intersecting boxes and allows separated boxes', () => {
  assert.equal(
    rectsOverlap(
      { left: 0, top: 0, right: 100, bottom: 100 },
      { left: 90, top: 90, right: 190, bottom: 190 }
    ),
    true
  );
  assert.equal(
    rectsOverlap(
      { left: 0, top: 0, right: 100, bottom: 100 },
      { left: 105, top: 0, right: 205, bottom: 100 }
    ),
    false
  );
});
