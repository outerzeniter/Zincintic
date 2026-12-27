import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  describeCard, equipment, EVOLVED_ITEMS, ITEMS, levelOf, NOT_UPGRADED, stackCards, STARTING_ITEMS,
  STARTING_LOADOUT,
} from '../../src/game/items/items.ts';
import { rollReward } from '../../src/game/items/rewards.ts';
import { loadSave } from '../../src/game/save/load.ts';
import { isUnlocked, NEW_SAVE, type Save } from '../../src/game/save/save.ts';
import { type Action, update } from '../../src/game/save/update.ts';
import { CIRCUITS } from '../../src/game/world/circuits.ts';
import { DAILY_CHANGES } from '../../src/game/world/daily.ts';
import { leave, REWARD, run, study, win } from '../helpers/save.ts';
import { seeded } from '../helpers/seeded.ts';

describe('rooms and gear', () => {
  const open = run(NEW_SAVE, ...study(25));

  test('a fight pays out once, clears the room and leads to the next one', () => {
    assert.equal(update(NEW_SAVE, win), NEW_SAVE);
    const won = update(open, win);
    assert.equal(won.cogs, 10);
    assert.equal(update(won, win), won);
    assert.deepEqual(won.log[0].beaten, ['Sentry Node', 'Voltage Spike']);
    const next = update(won, leave);
    assert.equal(next.room, 1);
    assert.deepEqual(next.door, { state: 'locked' });
  });

  test('beating the boss starts a new lap and unlocks the next circuit', () => {
    let save = NEW_SAVE;
    for (let room = 0; room < 6; room++) save = run(save, ...study(25), win, leave);
    assert.deepEqual(save.progress.starter, { cleared: [], laps: 1 });
    assert.equal(save.room, 0);
    assert.ok(isUnlocked(save, 'coolant'));
    assert.ok(!isUnlocked(save, 'garden'));
    assert.equal(run(save, { type: 'chooseCircuit', circuit: 'garden' }), save);
    assert.equal(run(save, { type: 'chooseCircuit', circuit: 'coolant' }).circuit, 'coolant');
  });

  test('an unbeatable room can be made easier, down to a Spark', () => {
    const hard = run(NEW_SAVE, ...study(90));
    const easiest = run(hard, ...Array<Action>(5).fill({ type: 'makeEasier' }));
    assert.ok(hard.door.state === 'open' && easiest.door.state === 'open');
    assert.deepEqual(easiest.door, { ...hard.door, class: 'spark', eased: 3 });
  });

  test('found gear fills an empty slot but never replaces what is worn', () => {
    const reward = { ...REWARD, items: ['visor-helm', 'fuse-saber'] };
    const won = update(open, { type: 'winFight', reward });
    assert.equal(won.loadout.helmet, 'visor-helm');
    assert.equal(won.loadout.weapon, 'arc-blade');
    const swapped = run(won, leave, { type: 'equip', item: 'fuse-saber' });
    assert.equal(swapped.loadout.weapon, 'fuse-saber');
    assert.equal(update(swapped, { type: 'unequip', item: 'fuse-saber' }), swapped);
    assert.equal(update(swapped, { type: 'equip', item: 'breaker' }), swapped, 'not owned');
  });

  test('each upgrade either strengthens an item or adds something to it', () => {
    const rich: Save = { ...NEW_SAVE, cogs: 100, materials: { wire: 1, capacitor: 5 } };
    const deckOf = (save: Save) => equipment(save.items, save.loadout).deck.map(describeCard);
    const stronger = update(rich, { type: 'upgrade', item: 'arc-blade', kind: 'enhance' });
    assert.equal(stronger.cogs, 80);
    assert.equal(stronger.materials.wire, 0);
    assert.ok(deckOf(stronger).includes('9 damage') && !deckOf(rich).includes('9 damage'));
    const wider = update(stronger, { type: 'upgrade', item: 'arc-blade', kind: 'add' });
    assert.equal(wider.cogs, 0, 'the second upgrade costs more');
    assert.equal(deckOf(wider).length, deckOf(rich).length + 1);
    for (const poor of [{ ...rich, cogs: 19 }, { ...rich, materials: { wire: 5 } }]) {
      assert.equal(update(poor, { type: 'upgrade', item: 'arc-blade', kind: 'add' }), poor);
    }
  });

  test('two upgraded items merge into an evolved one that replaces them', () => {
    const ready: Save = {
      ...NEW_SAVE,
      cogs: 255,
      items: { ...STARTING_ITEMS, 'arc-blade': { enhanced: 1, added: 1 }, 'fuse-saber': { enhanced: 2, added: 0 } },
    };
    const merge: Action = { type: 'merge', into: 'plasma-edge' };
    const merged = update(ready, merge);
    assert.equal(merged.cogs, 5);
    assert.equal(merged.loadout.weapon, 'plasma-edge');
    assert.ok(!('arc-blade' in merged.items) && !('fuse-saber' in merged.items));
    assert.deepEqual(merged.merged, ['arc-blade', 'fuse-saber']);
    assert.equal(equipment(merged.items, merged.loadout).deck.length > 0, true);
    const again: Save = { ...ready, items: { ...ready.items, 'plasma-edge': { enhanced: 2, added: 1 } } };
    assert.equal(update(again, merge), again, 'a second merge would wipe the upgrades of the first');
    const early: Save = { ...ready, items: { ...ready.items, 'fuse-saber': NOT_UPGRADED } };
    assert.equal(update(early, merge), early);
    const [starter] = CIRCUITS;
    const every = { items: {}, merged: starter.loot.filter((id) => id !== 'volt-bow'), creatures: [] };
    assert.deepEqual(rollReward({ circuit: starter, room: 5, minutes: 90 }, DAILY_CHANGES[0], every, seeded(1)).items, ['volt-bow']);
  });

  test('merging always leaves a weapon to fight with', () => {
    for (const { id, slot, from } of EVOLVED_ITEMS) {
      assert.ok(from!.every((part) => part in ITEMS && !ITEMS[part].from), id);
      if (from!.some((part) => ITEMS[part].slot === 'weapon')) assert.equal(slot, 'weapon', id);
    }
  });

  test('helmets add health', () => {
    assert.equal(equipment(STARTING_ITEMS, STARTING_LOADOUT).maxHealth, 32);
    const items = { ...STARTING_ITEMS, 'visor-helm': NOT_UPGRADED };
    assert.equal(equipment(items, { ...STARTING_LOADOUT, helmet: 'visor-helm' }).maxHealth, 35);
  });

  test('the same cards are stacked, and other cards are not', () => {
    const { deck } = equipment(STARTING_ITEMS, STARTING_LOADOUT);
    assert.deepEqual(stackCards(deck).map(({ card, count }) => [card.name, count]), [['Slash', 5], ['Brace', 4], ['Scan', 1]]);
  });

  test('a creature is only in the codex once it is scanned', () => {
    const won = update(open, { type: 'winFight', reward: { ...REWARD, creature: 'chip-crab' } });
    assert.deepEqual(won.creatures, []);
    const scanned = update(won, { type: 'scanCreature' });
    assert.deepEqual(scanned.creatures, ['chip-crab']);
    assert.equal(update(scanned, { type: 'scanCreature' }), scanned);
  });

  test('a save from an older version of this format keeps its progress', () => {
    const { claimed: _missing, ...older } = { ...NEW_SAVE, cogs: 42 };
    assert.deepEqual(loadSave(JSON.stringify(older)), { ...NEW_SAVE, cogs: 42 });
    const { cogs: _cogs, ...beforeCogs } = older;
    const reward = { parts: 7, items: [], materials: {}, creature: null };
    const renamed = loadSave(JSON.stringify({ ...beforeCogs, parts: 42, door: { state: 'cleared', reward } }));
    const door = { state: 'cleared', reward: { cogs: 7, items: [], materials: {}, creature: null } };
    assert.deepEqual(renamed, { ...NEW_SAVE, cogs: 42, door });
    const plainLevels = { ...NEW_SAVE, items: { 'arc-blade': 3, 'volt-bow': 2, 'scout-drone': 1 }, door: { state: 'open', class: 'surge' }, beaten: ['vine-crawler', 'dead-pixel'], pulse: { minutes: 37, total: 3, done: 1 } };
    const read = loadSave(JSON.stringify(plainLevels));
    assert.deepEqual(Object.values(read.items).map(levelOf), [3, 2, 1]);
    assert.deepEqual(read.door, { state: 'open', class: 'surge', seed: 0, minutes: 50, eased: 0 });
    assert.deepEqual(read.beaten, ['wire-stripper', 'dead-pixel']);
    assert.equal(read.pulse?.minutes, 35);
  });
});
