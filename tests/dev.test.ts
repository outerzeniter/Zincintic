import assert from 'node:assert/strict';
import { test } from 'node:test';

import { finishTimer, openRoomNow, unlockEverything, upgradeEverything } from '../src/dev/cheats.ts';
import { openRoom } from '../src/game/fight/encounter.ts';
import { ITEMS, levelOf, maxLevel } from '../src/game/items/items.ts';
import { isUnlocked, NEW_SAVE } from '../src/game/save/save.ts';
import { update } from '../src/game/save/update.ts';
import { CIRCUITS } from '../src/game/world/circuits.ts';
import { seeded } from './helpers/seeded.ts';

test('everything can be unlocked and fully upgraded', () => {
  const save = upgradeEverything(unlockEverything(NEW_SAVE));
  assert.ok(CIRCUITS.every(({ id }) => isUnlocked(save, id)));
  assert.deepEqual(Object.keys(save.items).sort(), Object.keys(ITEMS).sort());
  for (const [id, upgrades] of Object.entries(save.items)) assert.equal(levelOf(upgrades), maxLevel(id), id);
});

test('any room can be opened, and the timer can be finished', () => {
  for (const { id, rooms } of CIRCUITS) {
    rooms.forEach((_, room) => {
      const fight = openRoom(openRoomNow(NEW_SAVE, id, room, 'overload', 2), '2026-12-26', seeded(1));
      assert.ok(fight!.opponents.length > 0);
    });
  }
  const studying = update(NEW_SAVE, { type: 'startSession', now: 1000, minutes: 300, pulses: 1 });
  const done = update(finishTimer(studying, 5000), { type: 'checkTimer', now: 5000 });
  assert.ok(done.door.state === 'open' && done.door.class === 'overload');
});
