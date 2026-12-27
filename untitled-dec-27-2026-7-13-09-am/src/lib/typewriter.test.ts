import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canRequestExplanation,
  getFullVariantText,
  MAX_EXPLAIN_REQUESTS,
  sliceVariantByLength,
  stepCharacterAccumulator,
  TYPEWRITER_VARIANTS,
} from './typewriter';

test('getFullVariantText concatenates prefix, phrase, and suffix', () => {
  const v = TYPEWRITER_VARIANTS[0];
  assert.equal(getFullVariantText(v), `${v.prefix}${v.phrase}${v.suffix}`);
});

test('sliceVariantByLength splits cleanly across prefix, phrase, and suffix boundaries', () => {
  const sample = { prefix: 'Hello ', phrase: 'world', suffix: '!' };

  assert.deepEqual(sliceVariantByLength(sample, 0), { prefix: '', phrase: '', suffix: '' });
  assert.deepEqual(sliceVariantByLength(sample, 3), { prefix: 'Hel', phrase: '', suffix: '' });
  assert.deepEqual(sliceVariantByLength(sample, 8), {
    prefix: 'Hello ',
    phrase: 'wo',
    suffix: '',
  });
  assert.deepEqual(sliceVariantByLength(sample, 12), {
    prefix: 'Hello ',
    phrase: 'world',
    suffix: '!',
  });
  assert.deepEqual(sliceVariantByLength(sample, 100), sample);
});

test('stepCharacterAccumulator advances forward, clamps at target, and reverses cleanly', () => {
  const forward = stepCharacterAccumulator(0, 50, 40, 2, 10, 1);
  assert.equal(forward.nextCount, 4);
  assert.equal(forward.reachedTarget, false);

  const clampedForward = stepCharacterAccumulator(0, 1000, 100, 8, 10, 1);
  assert.equal(clampedForward.nextCount, 10);
  assert.equal(clampedForward.reachedTarget, true);
  assert.equal(clampedForward.nextAccumulator, 0);

  const backward = stepCharacterAccumulator(0, 50, 60, 5, 0, -1);
  assert.equal(backward.nextCount, 2);
  assert.equal(backward.reachedTarget, false);

  const clampedBackward = stepCharacterAccumulator(0, 100, 100, 1, 0, -1);
  assert.equal(clampedBackward.nextCount, 0);
  assert.equal(clampedBackward.reachedTarget, true);
});

test('canRequestExplanation enforces the session limit of 8 requests', () => {
  assert.equal(MAX_EXPLAIN_REQUESTS, 8);
  assert.equal(canRequestExplanation(0), true);
  assert.equal(canRequestExplanation(7), true);
  assert.equal(canRequestExplanation(8), false);
  assert.equal(canRequestExplanation(12), false);
});
