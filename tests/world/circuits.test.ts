import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { CREATURE_ART } from '../../src/art/creatures.ts';
import { EFFECT_ART } from '../../src/art/effects.ts';
import { ENEMY_ART } from '../../src/art/enemies/index.ts';
import { CLASS_ART, ITEM_ART } from '../../src/art/items/index.ts';
import { MATERIAL_ART } from '../../src/art/materials.ts';
import { ENEMIES } from '../../src/game/fight/enemies.ts';
import { PROPS } from '../../src/game/fight/props.ts';
import {
  ITEMS, itemStats, levelOf, maxLevel, NOT_UPGRADED, STARTING_ITEMS, upgraded,
} from '../../src/game/items/items.ts';
import { CLOSE_WEAPONS } from '../../src/game/items/list/closeWeapons.ts';
import { FAR_WEAPONS } from '../../src/game/items/list/farWeapons.ts';
import { canAfford, MATERIALS, upgradeCost } from '../../src/game/items/materials.ts';
import { expectedReward, rollReward, sessionWorth } from '../../src/game/items/rewards.ts';
import { NEW_SAVE, type Save } from '../../src/game/save/save.ts';
import { MAX_MINUTES } from '../../src/game/study/duration.ts';
import { circuitById, CIRCUITS, openableRooms, visibleRooms } from '../../src/game/world/circuits.ts';
import { CLASSES, type ClassId } from '../../src/game/world/classes.ts';
import { CREATURES } from '../../src/game/world/creatures.ts';
import { DAILY_CHANGES } from '../../src/game/world/daily.ts';
import { enemiesFor, guards, lastGuard } from '../../src/game/world/guards.ts';
import { run } from '../helpers/save.ts';
import { seeded } from '../helpers/seeded.ts';

describe('circuits', () => {
  for (const circuit of CIRCUITS) {
    test(`${circuit.name}: every room can be reached and the boss is always reachable`, () => {
      const cleared: number[] = [];
      while (openableRooms(circuit, cleared).length > 0) {
        cleared.push(openableRooms(circuit, cleared)[0]);
      }
      assert.equal(cleared.length, circuit.rooms.length);
      assert.equal(circuit.rooms.filter((room) => room.guard === 'boss').length, 1);
      assert.ok(circuit.rooms.every((room) => [room.enemies, ...(room.others ?? [])].flat().every((id) => id in ENEMIES)));
      assert.ok(circuit.loot.every((id) => id in ITEMS));
    });
  }

  test('garden branches, and one branch is enough to reach the boss', () => {
    const garden = circuitById('garden');
    assert.deepEqual(openableRooms(garden, [0]), [1, 2, 3]);
    assert.ok(openableRooms(garden, [0, 2, 5]).includes(7));
  });

  test('every Circuit has a boss at the end and a mini-boss every 2 to 3 rooms, from 5 or more', () => {
    for (const circuit of CIRCUITS) {
      const visits = (room: number) => Array.from({ length: 60 }, (_, seed) => lastGuard(circuit, { room, classId: 'spark', seed })?.id);
      const walk = (room: number, since: number) => {
        const { guard } = circuit.rooms[room];
        const next = circuit.wires.filter(({ from, decoration }) => from === room && !decoration);
        assert.equal(guard === 'boss', next.length === 0 && !circuit.rooms[room].treasure, `${circuit.id} ${room}`);
        assert.ok(since <= 3, `${circuit.id} ${room} is ${since} rooms after the last one`);
        next.forEach(({ to }) => walk(to, guard ? 1 : since + 1));
        const met = new Set(visits(room));
        if (guard) assert.ok(met.size >= 5);
        else assert.deepEqual([...met], [undefined]);
      };
      walk(0, 1);
    }
  });

  test('dark rooms appear next to cleared ones', () => {
    const dark = circuitById('dark');
    assert.deepEqual(visibleRooms(dark, []), [0]);
    assert.deepEqual(visibleRooms(dark, [0, 1]), [0, 1, 2, 3]);
  });

  test('each difficulty has more or stronger enemies, in a bigger room', () => {
    const [starter] = CIRCUITS;
    const met = (classId: ClassId, room = 0, laps = 0) => enemiesFor(starter, laps, { room, classId, seed: 0 });
    assert.deepEqual(CLASSES.map(({ id }) => met(id).length), [1, 2, 3, 4]);
    assert.deepEqual(CLASSES.map(({ id }) => met(id, 5).length), [1, 2, 3, 4]);
    assert.ok(met('spark')[0].health < met('charge')[0].health && met('charge')[0].health < met('overload')[0].health);
    assert.ok(met('charge', 0, 1)[0].health > met('charge')[0].health);
    const tiles = CLASSES.map(({ size }) => size.columns * size.rows);
    assert.deepEqual(tiles, [...tiles].sort((a, b) => a - b));
  });

  test('supports only come with others, behind them, and artillery turns up in big rooms', () => {
    for (const circuit of CIRCUITS) {
      const seen = new Set<string>();
      for (const { id: classId } of CLASSES) {
        for (let room = 0; room < circuit.rooms.length; room++) {
          for (let seed = 0; seed < 12; seed++) {
            const group = guards(circuit, { room, classId, seed });
            const supports = group.filter((id) => ENEMIES[id].role === 'support');
            assert.ok(supports.length < group.length, `${circuit.id} ${room}`);
            assert.deepEqual(group.slice(group.length - supports.length), supports);
            group.forEach((id) => seen.add(id));
          }
        }
      }
      const met = [...seen].map((id) => ENEMIES[id]);
      assert.ok(met.some(({ type }) => type === 'artillery') && new Set(met.map(({ role }) => role)).size === 3, circuit.id);
    }
  });

  test('each Circuit has special props and enemies of its own', () => {
    const special = CIRCUITS.map(({ props }) => new Set(props.special.flat()));
    for (const [index, own] of special.entries()) {
      assert.ok(own.size >= 2);
      for (const id of own) assert.equal(special.findIndex((other) => other.has(id)), index, id);
    }
    const found = CIRCUITS.flatMap(({ props: { always, sometimes, special } }) => [...always, ...sometimes, ...special.flat()]);
    for (const { id } of PROPS) assert.ok(found.includes(id), `${id} is in no room`);
  });

  test('every weapon category has plenty to find', () => {
    for (const { itemClass, id } of CLOSE_WEAPONS.concat(FAR_WEAPONS)) {
      assert.ok(CLOSE_WEAPONS.concat(FAR_WEAPONS).filter((other) => other.itemClass === itemClass).length >= 7, id);
    }
  });

  test('every enemy a room held counts as beaten', () => {
    const open: Save = { ...NEW_SAVE, door: { state: 'open', class: 'overload', seed: 0, minutes: 90, eased: 0 } };
    const won = run(open, { type: 'winFight', reward: { cogs: 1, items: [], materials: {}, creature: null } });
    assert.deepEqual(won.beaten, ['sentry-node', 'voltage-spike', 'packet-mortar', 'patch-bot']);
  });

  test('every item can be found somewhere or merged, but not both', () => {
    const found = new Set([...Object.keys(STARTING_ITEMS), ...CIRCUITS.flatMap((c) => c.loot)]);
    for (const { id, from } of Object.values(ITEMS)) assert.equal(found.has(id), !from, id);
  });

  test('every item has its own effect, and every upgrade changes what it says', () => {
    const items = Object.values(ITEMS);
    assert.equal(new Set(items.map(({ perk }) => perk.name)).size, items.length);
    assert.equal(new Set(items.map(({ text }) => text)).size, items.length);
    for (const { id } of items) {
      let upgrades = NOT_UPGRADED;
      for (const kind of ['enhance', 'add'] as const) {
        for (let next = upgraded(id, upgrades, kind); next; next = upgraded(id, upgrades, kind)) {
          assert.notDeepEqual(itemStats(id, next), itemStats(id, upgrades), id);
          upgrades = next;
        }
      }
      assert.equal(levelOf(upgrades), maxLevel(id));
      const { cards } = itemStats(id, upgrades);
      assert.equal(new Set(cards.map(({ card }) => card.id)).size, cards.length, `${id} has two cards with one name`);
    }
  });

  test('everything has a picture, and every enemy moves', () => {
    const size = (frame: string) => {
      const lines = frame.replace(/^\n|\n\s*$/g, '').split('\n');
      return lines.length;
    };
    for (const id of Object.keys(ENEMIES)) {
      const { frames } = ENEMY_ART[id];
      assert.ok(new Set(frames).size >= 3, id);
      assert.equal(new Set(frames.map(size)).size, 1, `${id} jumps between frames`);
    }
    assert.deepEqual(Object.keys(ENEMY_ART).sort(), Object.keys(ENEMIES).sort());
    for (const { id, itemClass } of Object.values(ITEMS)) assert.ok(ITEM_ART[id] ?? CLASS_ART[itemClass], id);
    for (const { id } of MATERIALS) assert.ok(MATERIAL_ART[id], id);
    for (const { frames } of Object.values(EFFECT_ART)) assert.equal(frames.length, 4);
    for (const { id } of CREATURES) assert.ok(CREATURE_ART[id], id);
  });

  test('one long session is always worth more than short ones that add up to it', () => {
    const [starter] = CIRCUITS;
    const cogs = (minutes: number) => expectedReward({ circuit: starter, room: 0, minutes }, DAILY_CHANGES[1]).cogs;
    for (let minutes = 10; minutes <= MAX_MINUTES; minutes += 5) {
      for (let first = 5; first < minutes; first += 5) {
        assert.ok(cogs(first) + cogs(minutes - first) <= cogs(minutes), `${first} + ${minutes - first}`);
      }
    }
    assert.deepEqual([5, 25, 60, 120, 300].map(cogs), [1, 10, 30, 90, 930]);
    assert.ok(sessionWorth(120) - sessionWorth(60) > 1.99 * sessionWorth(60), 'each hour is worth twice the one before');
  });

  test('what the study screen promises is what the room holds', () => {
    const coolant = circuitById('coolant');
    const opened = { circuit: coolant, room: 1, minutes: 120 };
    const { cogs, materials } = expectedReward(opened, DAILY_CHANGES[0]);
    const found = { items: {}, merged: [], creatures: [] };
    const random = seeded(1);
    const rolls = Array.from({ length: 2000 }, () => rollReward(opened, DAILY_CHANGES[0], found, random));
    assert.ok(rolls.every((reward) => reward.cogs === cogs));
    for (const { material, amount } of materials) {
      const counts = rolls.map((reward) => reward.materials[material.id] ?? 0);
      assert.ok(counts.every((count) => count === Math.floor(amount) || count === Math.floor(amount) + 1), material.id);
      const mean = counts.reduce((a, b) => a + b) / counts.length;
      assert.ok(Math.abs(mean - amount) < 0.1, `${material.id}: ${mean} for ${amount}`);
    }
    assert.ok(materials.some(({ material }) => material.id === 'coolant') && !materials.some(({ material }) => material.id === 'solder'));
  });

  test('later upgrades need a material from the Circuit an item was found in', () => {
    const first = upgradeCost('ice-drone', NOT_UPGRADED, 'enhance');
    assert.deepEqual(first, { cogs: 20, materials: { wire: 1 } });
    const third = upgradeCost('ice-drone', { enhanced: 1, added: 1 }, 'enhance');
    assert.deepEqual(third, { cogs: 180, materials: { wire: 12, coolant: 2 } });
    assert.ok(!canAfford({ cogs: 999, materials: { wire: 99 } }, third));
    assert.deepEqual(upgradeCost('ice-drone', { enhanced: 1, added: 1 }, 'add').materials, { capacitor: 12, 'thermal-paste': 2 });
  });

  test('rewards only hold new things, and bosses always drop an item', () => {
    const [starter] = CIRCUITS;
    const [plain] = DAILY_CHANGES.filter((change) => change.name === 'Rust');
    for (let seed = 1; seed <= 200; seed++) {
      const found = { items: STARTING_ITEMS, merged: [], creatures: ['chip-crab'] };
      const reward = rollReward({ circuit: starter, room: 5, minutes: 90 }, plain, found, seeded(seed));
      assert.equal(new Set(reward.items).size, 2);
      assert.ok(reward.items.every((id) => !(id in STARTING_ITEMS)));
      assert.notEqual(reward.creature, 'chip-crab');
    }
    const all = { items: Object.fromEntries(starter.loot.map((id) => [id, NOT_UPGRADED])), merged: [], creatures: [] };
    assert.deepEqual(rollReward({ circuit: starter, room: 5, minutes: 90 }, plain, all, seeded(1)).items, []);
  });
});
