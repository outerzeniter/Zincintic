import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DOOR } from '../../src/art/logo.ts';
import { BOOT_MS, bootFrame, COLUMNS, LETTERS_MS, MASK, wordmark } from '../../src/features/boot/bootFrames.ts';

test('the logo fills in, glitches, and never changes its size', () => {
  for (let ms = 0; ms <= BOOT_MS; ms += 20) {
    const { rows, loaded } = bootFrame(ms, Math.random);
    assert.equal(rows.length, MASK.length);
    assert.ok(rows.every((row) => row.length === COLUMNS), `at ${ms} ms`);
    assert.ok(loaded >= 0 && loaded <= 1);
  }
  assert.equal(bootFrame(0, Math.random).rows.join('').trim(), '');
  assert.match(bootFrame(LETTERS_MS, Math.random).rows.join(''), /^[01 ]+$/);
  assert.equal(bootFrame(BOOT_MS, Math.random).loaded, 1);
  assert.deepEqual(wordmark(() => 0).map((row) => row.replaceAll('0', '#').trimEnd()), MASK.map((row) => row.trimEnd()));
});

test('every frame of the door is as large as the others', () => {
  const sizes = DOOR.frames.map((frame) => frame.split('\n').map((row) => row.length).join());
  assert.equal(new Set(sizes).size, 1);
});
