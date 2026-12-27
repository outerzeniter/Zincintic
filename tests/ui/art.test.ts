import assert from 'node:assert/strict';
import { test } from 'node:test';

import { CIRCUIT_ICONS } from '../../src/art/circuitIcons.ts';
import { ITEM_ART } from '../../src/art/items/index.ts';
import { ITEMS } from '../../src/game/items/items.ts';

test('every item has a picture of its own, and no two look the same', () => {
  const pictures = Object.keys(ITEMS).map((id) => ITEM_ART[id]?.picture);
  assert.deepEqual(Object.keys(ITEMS).filter((id) => !ITEM_ART[id]), []);
  assert.equal(new Set(pictures).size, pictures.length);
});

test('the signs of Circuits fill their grid', () => {
  for (const [id, { picture }] of Object.entries(CIRCUIT_ICONS)) {
    assert.deepEqual(picture.trim().split('\n').map((line) => line.length), Array(13).fill(13), id);
  }
});
