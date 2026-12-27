import assert from 'node:assert/strict';
import { test } from 'node:test';

import { jaggedOutline } from '../../src/ui/shared/jagged.ts';
import { seeded } from '../helpers/seeded.ts';

test('jagged outlines never leave their box', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const numbers = jaggedOutline(160, 56, 5, seeded(seed)).match(/[\d.-]+/g)!.map(Number);
    assert.ok(numbers.every((n, i) => n >= 0 && n <= (i % 2 === 0 ? 160 : 56)));
  }
});
