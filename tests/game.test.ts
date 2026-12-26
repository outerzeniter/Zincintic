import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { CREATURE_ART } from '../src/art/creatures.ts';
import { EFFECT_ART } from '../src/art/effects.ts';
import { ENEMY_ART } from '../src/art/enemies.ts';
import { CLASS_ART, ITEM_ART } from '../src/art/items.ts';
import { MATERIAL_ART } from '../src/art/materials.ts';
import { bountiesFor, TIERS } from '../src/game/bounties.ts';
import { breakMinutes } from '../src/game/breaks.ts';
import { CIRCUITS, circuitById, enemiesFor, guards, openableRooms, visibleRooms } from '../src/game/circuits.ts';
import { CLASSES, classFor, type ClassId } from '../src/game/classes.ts';
import { CREATURES } from '../src/game/creatures.ts';
import { DAILY_CHANGES, dailyChange } from '../src/game/daily.ts';
import { addDays, dayName, dayOf, daysBetween, monthName, readTime, startOfMonth, timeName, weekOf, weeksOf } from '../src/game/dates.ts';
import { formatMinutes, MAX_MINUTES, MIN_MINUTES, MINUTE_STEP, snapMinutes } from '../src/game/duration.ts';
import { ENEMIES } from '../src/game/enemies.ts';
import {
  describeCard, equipment, EVOLVED_ITEMS, ITEMS, itemStats, levelOf, maxLevel, NOT_UPGRADED, STARTING_ITEMS, STARTING_LOADOUT,
  stackCards, upgraded,
} from '../src/game/items.ts';
import { suggestOrder, type Task, whyNow } from '../src/game/navigator.ts';
import { canAfford, MATERIALS, upgradeCost } from '../src/game/materials.ts';
import { expectedReward, rollReward, sessionWorth } from '../src/game/rewards.ts';
import { type Action, isUnlocked, loadSave, NEW_SAVE, pausesFor, type Save, update } from '../src/game/save.ts';
import { dueForReview, type LogEntry, subjectMinutes, weekMinutes } from '../src/game/studyLog.ts';
import { jaggedOutline } from '../src/ui/jagged.ts';
import { seeded } from './seeded.ts';

const MINUTE = 60_000;
const NOW = new Date(2026, 11, 26, 10).getTime();
const TODAY = '2026-12-26';

const run = (save: Save, ...actions: Action[]) => actions.reduce(update, save);
const study = (minutes: number, now = NOW, pulses = 1): Action[] => [
  { type: 'startSession', now, minutes, pulses },
  { type: 'checkTimer', now: now + minutes * MINUTE },
];
const REWARD = { parts: 10, materials: { wire: 1 }, items: [], creature: null };
const win: Action = { type: 'winFight', reward: REWARD };
const leave: Action = { type: 'leaveRoom' };

describe('studying', () => {
  const studying = run(NEW_SAVE, { type: 'startSession', now: NOW, minutes: 25, pulses: 1 });

  test('the door stays locked until the timer ends', () => {
    assert.equal(update(studying, { type: 'checkTimer', now: NOW + 25 * MINUTE - 1 }), studying);
  });

  test('finishing opens the door and logs the session, however late the game is opened', () => {
    const done = update(studying, { type: 'checkTimer', now: NOW + 300 * MINUTE });
    assert.ok(done.door.state === 'open' && done.door.class === 'charge');
    assert.equal(done.session, null);
    assert.equal(done.log[0].minutes, 25);
    assert.equal(done.log[0].endedAt, NOW + 25 * MINUTE);
    assert.equal(done.breakEndsAt, NOW + 310 * MINUTE, 'the break starts on return');
  });

  test('stopping early leaves the door locked and logs nothing', () => {
    assert.deepEqual(update(studying, { type: 'stopEarly' }), NEW_SAVE);
  });

  test('pausing stops the timer, and resuming adds the time back', () => {
    const paused = update(studying, { type: 'pause', now: NOW + 10 * MINUTE });
    assert.equal(update(paused, { type: 'checkTimer', now: NOW + 500 * MINUTE }), paused);
    const resumed = update(paused, { type: 'resume', now: NOW + 40 * MINUTE });
    assert.equal(resumed.session!.endsAt, NOW + 55 * MINUTE);
    assert.equal(update(resumed, { type: 'pause', now: NOW + 41 * MINUTE }), resumed, 'one pause under an hour');
    const done = update(resumed, { type: 'checkTimer', now: NOW + 55 * MINUTE });
    assert.equal(done.log[0].minutes, 25, 'paused time does not count as studying');
  });

  test('there is one pause, and one more for each full hour', () => {
    assert.deepEqual([5, 55, 60, 119, 120, 300].map(pausesFor), [1, 1, 2, 2, 3, 6]);
  });

  test('a session cannot start while one is running or a door is open', () => {
    const start: Action = { type: 'startSession', now: NOW, minutes: 1, pulses: 1 };
    assert.equal(update(studying, start), studying);
    const open = run(NEW_SAVE, ...study(25));
    assert.equal(update(open, start), open);
  });

  test('session classes start at 25, 50 and 90 minutes', () => {
    const names = [1, 24, 25, 49, 50, 89, 90, 720].map((minutes) => classFor(minutes).id);
    assert.deepEqual(names, ['spark', 'spark', 'charge', 'charge', 'surge', 'surge', 'overload', 'overload']);
  });

  test('a Pulse run counts each session and ends after the last room', () => {
    const first = run(NEW_SAVE, ...study(25, NOW, 2));
    assert.deepEqual(first.pulse, { minutes: 25, total: 2, done: 1 });
    const between = run(first, win, leave);
    assert.equal(between.pulse?.done, 1);
    assert.equal(run(between, { type: 'endPulseRun' }).pulse, null);
    assert.equal(run(between, ...study(25), win, leave).pulse, null);
  });

  test('breaks follow the chosen style', () => {
    assert.equal(breakMinutes('fixed', 7, 90), 7);
    assert.equal(breakMinutes('flexible', 7, 50), 10);
    assert.equal(breakMinutes('flexible', 7, 5), 3);
    assert.equal(breakMinutes('own', 7, 50), null);
  });

  test('study time goes from 5 minutes to 5 hours in steps of 5', () => {
    assert.deepEqual([MIN_MINUTES, MAX_MINUTES, MINUTE_STEP], [5, 300, 5]);
    assert.deepEqual([-20, 1, 7, 8, 37, 299, 900].map(snapMinutes), [5, 5, 5, 10, 35, 300, 300]);
    const quick = update(NEW_SAVE, { type: 'startSession', now: NOW, minutes: 1, pulses: 1 });
    assert.equal(quick.session!.endsAt, NOW + 5 * MINUTE, 'a shorter session cannot be started');
    assert.equal(formatMinutes(90), '1 h 30 min');
    assert.equal(formatMinutes(120), '2 h');
  });
});

describe('rooms and gear', () => {
  const open = run(NEW_SAVE, ...study(25));

  test('a fight pays out once, clears the room and leads to the next one', () => {
    assert.equal(update(NEW_SAVE, win), NEW_SAVE);
    const won = update(open, win);
    assert.equal(won.parts, 10);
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
    const rich: Save = { ...NEW_SAVE, parts: 30, materials: { wire: 1, capacitor: 2 } };
    const deckOf = (save: Save) => equipment(save.items, save.loadout).deck.map(describeCard);
    const stronger = update(rich, { type: 'upgrade', item: 'arc-blade', kind: 'enhance' });
    assert.equal(stronger.parts, 20);
    assert.equal(stronger.materials.wire, 0);
    assert.ok(deckOf(stronger).includes('7 damage') && !deckOf(rich).includes('7 damage'));
    const wider = update(stronger, { type: 'upgrade', item: 'arc-blade', kind: 'add' });
    assert.equal(wider.parts, 0, 'the second upgrade costs more');
    assert.equal(deckOf(wider).length, deckOf(rich).length + 1);
    for (const poor of [{ ...rich, parts: 9 }, { ...rich, materials: { wire: 5 } }]) {
      assert.equal(update(poor, { type: 'upgrade', item: 'arc-blade', kind: 'add' }), poor);
    }
  });

  test('two upgraded items merge into an evolved one that replaces them', () => {
    const ready: Save = {
      ...NEW_SAVE,
      parts: 45,
      items: { ...STARTING_ITEMS, 'arc-blade': { enhanced: 1, added: 1 }, 'fuse-saber': { enhanced: 2, added: 0 } },
    };
    const merge: Action = { type: 'merge', into: 'plasma-edge' };
    const merged = update(ready, merge);
    assert.equal(merged.parts, 5);
    assert.equal(merged.loadout.weapon, 'plasma-edge');
    assert.ok(!('arc-blade' in merged.items) && !('fuse-saber' in merged.items));
    assert.deepEqual(merged.merged, ['arc-blade', 'fuse-saber']);
    assert.equal(equipment(merged.items, merged.loadout).deck.length > 0, true);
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
    const { claimed: _missing, ...older } = { ...NEW_SAVE, parts: 42 };
    assert.deepEqual(loadSave(JSON.stringify(older)), { ...NEW_SAVE, parts: 42 });
    const plainLevels = { ...NEW_SAVE, items: { 'arc-blade': 3, 'volt-bow': 2, 'scout-drone': 1 }, door: { state: 'open', class: 'surge' }, beaten: ['vine-crawler', 'dead-pixel'], pulse: { minutes: 37, total: 3, done: 1 } };
    const read = loadSave(JSON.stringify(plainLevels));
    assert.deepEqual(Object.values(read.items).map(levelOf), [3, 2, 1]);
    assert.deepEqual(read.door, { state: 'open', class: 'surge', seed: 0, minutes: 50, eased: 0 });
    assert.deepEqual(read.beaten, ['wire-stripper', 'dead-pixel']);
    assert.equal(read.pulse?.minutes, 35);
  });
});

describe('circuits', () => {
  for (const circuit of CIRCUITS) {
    test(`${circuit.name}: every room can be reached and the boss is always reachable`, () => {
      const cleared: number[] = [];
      while (openableRooms(circuit, cleared).length > 0) {
        cleared.push(openableRooms(circuit, cleared)[0]);
      }
      assert.equal(cleared.length, circuit.rooms.length);
      assert.equal(circuit.rooms.filter((room) => room.boss).length, 1);
      assert.ok(circuit.rooms.every((room) => [room.enemies, ...(room.others ?? [])].flat().every((id) => id in ENEMIES)));
      assert.ok(circuit.loot.every((id) => id in ITEMS));
    });
  }

  test('garden branches, and one branch is enough to reach the boss', () => {
    const garden = circuitById('garden');
    assert.deepEqual(openableRooms(garden, [0]), [1, 2, 3]);
    assert.ok(openableRooms(garden, [0, 2, 5]).includes(7));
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
    assert.deepEqual(CLASSES.map(({ id }) => met(id, 5).length), [1, 1, 2, 3], 'the boss always shows up');
    assert.ok(met('spark')[0].health < met('charge')[0].health && met('charge')[0].health < met('overload')[0].health);
    assert.ok(met('charge', 0, 1)[0].health > met('charge')[0].health);
    const tiles = CLASSES.map(({ size }) => size.columns * size.rows);
    assert.deepEqual(tiles, [...tiles].sort((a, b) => a - b));
    for (const circuit of CIRCUITS) {
      const group = guards(circuit, { room: 0, classId: 'surge', seed: 0 });
      assert.equal(group.filter((id) => ENEMIES[id].type === 'artillery').length, 1, circuit.id);
    }
  });

  test('every enemy a room held counts as beaten', () => {
    const open: Save = { ...NEW_SAVE, door: { state: 'open', class: 'overload', seed: 0, minutes: 90, eased: 0 } };
    const won = run(open, { type: 'winFight', reward: { parts: 1, items: [], materials: {}, creature: null } });
    assert.deepEqual(won.beaten, ['sentry-node', 'voltage-spike', 'packet-mortar']);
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
    const parts = (minutes: number) => expectedReward({ circuit: starter, room: 0, minutes }, DAILY_CHANGES[1]).parts;
    for (let minutes = 10; minutes <= MAX_MINUTES; minutes += 5) {
      for (let first = 5; first < minutes; first += 5) {
        assert.ok(parts(first) + parts(minutes - first) <= parts(minutes), `${first} + ${minutes - first}`);
      }
    }
    assert.deepEqual([5, 25, 60, 120, 300].map(parts), [1, 10, 30, 90, 930]);
    assert.ok(sessionWorth(120) - sessionWorth(60) > 1.99 * sessionWorth(60), 'each hour is worth twice the one before');
  });

  test('what the study screen promises is what the room holds', () => {
    const coolant = circuitById('coolant');
    const opened = { circuit: coolant, room: 1, minutes: 120 };
    const { parts, materials } = expectedReward(opened, DAILY_CHANGES[0]);
    const found = { items: {}, merged: [], creatures: [] };
    const random = seeded(1);
    const rolls = Array.from({ length: 2000 }, () => rollReward(opened, DAILY_CHANGES[0], found, random));
    assert.ok(rolls.every((reward) => reward.parts === parts));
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
    assert.deepEqual(first, { parts: 10, materials: { wire: 1 } });
    const third = upgradeCost('ice-drone', { enhanced: 1, added: 1 }, 'enhance');
    assert.deepEqual(third, { parts: 30, materials: { wire: 3, coolant: 1 } });
    assert.ok(!canAfford({ parts: 99, materials: { wire: 9 } }, third));
    assert.deepEqual(upgradeCost('ice-drone', { enhanced: 1, added: 1 }, 'add').materials, { capacitor: 3, 'thermal-paste': 1 });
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

describe('mission board', () => {
  const entry = (daysAgo: number, minutes: number, subject: string | null = null): LogEntry => ({
    endedAt: NOW - daysAgo * 24 * 60 * MINUTE,
    minutes,
    subject,
    task: null,
    circuit: 'starter',
    room: 0,
  });
  const task = (id: string, due: string, minutes: number, studied = 0): Task => ({
    id, title: id, subject: null, due, minutes, studied, done: false,
  });

  test('the navigator puts overdue work first, then what needs most time a day', () => {
    const tasks = [
      task('essay', '2027-01-05', 100),
      task('quiz', '2026-12-28', 60),
      task('late', '2026-12-24', 10),
    ];
    assert.deepEqual(suggestOrder(tasks, NOW).map(({ id }) => id), ['late', 'quiz', 'essay']);
    assert.equal(whyNow(tasks[1], NOW), '60 min left, about 30 a day');
    assert.equal(whyNow(tasks[2], NOW), 'Overdue by 2 days');
  });

  test('the time of day decides what is late and what is due first', () => {
    const at = (id: string, dueTime: string) => ({ ...task(id, TODAY, 60), dueTime });
    const order = suggestOrder([at('evening', '18:00'), at('noon', '12:00'), at('early', '08:00')], NOW);
    assert.deepEqual(order.map(({ id }) => id), ['early', 'noon', 'evening']);
    assert.equal(whyNow(order[0], NOW), 'Overdue since earlier today');
    assert.equal(whyNow(order[1], NOW), '60 min left, due in 2 h');
  });

  test('times are typed and shown on a 12-hour clock', () => {
    assert.deepEqual([readTime('5', '30', 'PM'), readTime('12', '00', 'AM'), readTime('12', '5', 'PM')], ['17:30', '00:00', '12:05']);
    for (const [hours, minutes] of [['0', '10'], ['13', '00'], ['5', '60'], ['', '00'], ['5', ''], ['x', '1']]) {
      assert.equal(readTime(hours, minutes, 'AM'), null, `${hours}:${minutes}`);
    }
    assert.deepEqual(['00:05', '12:00', '23:59'].map(timeName), ['12:05 AM', '12:00 PM', '11:59 PM']);
  });

  test('the calendar has every day of a month once, under the right weekday', () => {
    const weeks = weeksOf('2027-02-01');
    assert.equal(weeks.length, 4);
    assert.equal(weeksOf(startOfMonth(TODAY)).flat().filter(Boolean).length, 31);
    assert.equal(weeksOf(startOfMonth(TODAY))[0][1], '2026-12-01', 'a Tuesday');
    assert.equal(startOfMonth(TODAY, 2), '2027-02-01');
    assert.equal(monthName('2027-02-01'), 'February 2027');
  });

  test('a new task is slotted in without undoing a manual order', () => {
    const add = (id: string, due: string): Action => ({
      type: 'addTask', now: NOW, task: { id, title: id, subject: null, due, minutes: 60 },
    });
    const three = run(NEW_SAVE, add('b', '2026-12-30'), add('c', '2027-01-20'), add('a', '2026-12-27'));
    assert.deepEqual(three.tasks.map(({ id }) => id), ['a', 'b', 'c']);
    const moved = run(three, { type: 'moveTask', id: 'c', by: -1 });
    assert.deepEqual(moved.tasks.map(({ id }) => id), ['a', 'c', 'b']);
    assert.equal(run(moved, { type: 'moveTask', id: 'a', by: -1 }), moved);
  });

  test('studying for a task counts toward it and tags the log', () => {
    const save = run(
      NEW_SAVE,
      { type: 'addSubject', name: 'Biology' },
      { type: 'addTask', now: NOW, task: { id: 'q', title: 'Quiz', subject: 'Biology', due: TODAY, minutes: 60 } },
      { type: 'chooseTask', id: 'q' },
      ...study(25),
    );
    assert.equal(save.tasks[0].studied, 25);
    assert.equal(save.log[0].subject, 'Biology');
    assert.equal(save.log[0].task, 'Quiz');
  });

  test('the same subject is not added twice', () => {
    const save = run(NEW_SAVE, { type: 'addSubject', name: 'Math' }, { type: 'addSubject', name: ' math ' });
    assert.deepEqual(save.subjects, ['Math']);
    assert.equal(run(save, { type: 'addSubject', name: '  ' }), save);
  });

  test('each bounty tier pays once, and the next one pays more', () => {
    const log = Array.from({ length: 7 }, (_, i) => ({ ...entry(i, 60, `s${i}`), beaten: ['x'] }));
    const done = bountiesFor(log, TODAY, []).find((b) => b.progress === b.goal)!;
    const claim: Action = { type: 'claimBounty', id: done.id, now: NOW };
    const paid = run({ ...NEW_SAVE, log }, claim);
    assert.equal(paid.parts, done.reward);
    assert.equal(run(paid, claim), paid);
    const next = bountiesFor(log, TODAY, paid.claimed).find((b) => b.id.startsWith(done.id.slice(0, -1)))!;
    assert.equal(next.tier, 2);
    assert.ok(next.reward > done.reward && next.goal > done.goal);
    const unfinished = bountiesFor([], TODAY, [])[0];
    assert.equal(run(NEW_SAVE, { type: 'claimBounty', id: unfinished.id, now: NOW }), NEW_SAVE);
  });

  test('bounties pay at least 10 parts, and at least what their sessions earn', () => {
    const seen = new Map<string, number[]>();
    for (let i = 0; i < 90; i++) {
      const day = addDays(TODAY, i);
      const [first] = [bountiesFor([], day, [])];
      for (const { id } of first) {
        const [period, , key] = id.split(' ');
        const claimed: string[] = [];
        seen.set(`${period} ${key}`, Array.from({ length: TIERS }, (_, tier) => {
          const { reward } = bountiesFor([], day, claimed).find((b) => b.id.startsWith(id.slice(0, -1)))!;
          claimed.push(id.slice(0, -1) + (tier + 1));
          return reward;
        }));
      }
    }
    assert.equal(seen.size, 9);
    for (const [key, rewards] of seen) {
      assert.ok(rewards[0] >= 10, key);
      assert.ok(rewards.every((reward, i) => i === 0 || reward > rewards[i - 1]), key);
    }
    assert.ok(seen.get('weekly days')![0] >= Math.floor(3 * sessionWorth(45)));
  });

  test('a five minute session finishes no bounty', () => {
    const quick = { ...entry(0, 5, 'Math'), beaten: ['x'] };
    for (let i = 0; i < 60; i++) {
      const day = addDays(TODAY, i);
      const log = [{ ...quick, endedAt: NOW + i * 24 * 60 * MINUTE }];
      assert.ok(bountiesFor(log, day, []).every(({ progress, goal }) => progress < goal), day);
    }
  });

  test('there are always two different daily and two different weekly bounties', () => {
    for (let i = 0; i < 60; i++) {
      const bounties = bountiesFor([], addDays(TODAY, i), []);
      assert.equal(new Set(bounties.map(({ id }) => id)).size, 4);
      assert.equal(bounties.filter(({ period }) => period === 'weekly').length, 2);
      const claimed = bounties.flatMap(({ id }) => [1, 2, 3, 4].map((tier) => id.slice(0, -1) + tier));
      assert.ok(bountiesFor([], addDays(TODAY, i), claimed).every(({ id, tier }) => tier === TIERS && claimed.includes(id)));
    }
  });

  test('the log adds up days and subjects, and finds what to review', () => {
    const log = [entry(0, 25, 'Math'), entry(0, 10, 'Art'), entry(1, 50, 'Math'), entry(5, 30, 'Latin')];
    const week = weekMinutes(log, TODAY);
    assert.equal(week[0].day, '2026-12-21');
    assert.deepEqual(week.map(({ minutes }) => minutes), [30, 0, 0, 0, 50, 35, 0]);
    assert.deepEqual(subjectMinutes(log, ['Math', 'Art', 'Latin']).map((s) => s.subject), ['Art', 'Latin', 'Math']);
    assert.deepEqual(dueForReview(log, TODAY), [{ subject: 'Latin', days: 5 }]);
  });

  test('days are counted in local time, across years and clock changes', () => {
    assert.equal(dayOf(NOW), TODAY);
    assert.equal(addDays(TODAY, 7), '2027-01-02');
    assert.equal(daysBetween('2027-03-01', '2027-04-01'), 31);
    assert.equal(weekOf('2026-12-27'), '2026-12-21');
    assert.equal(dayName('2026-12-27', TODAY), 'tomorrow');
    assert.equal(dayName('2027-01-02', TODAY), 'Sat, Jan 2');
  });

  test('the daily change is the same all day and varies between days', () => {
    assert.equal(dailyChange(TODAY), dailyChange(TODAY));
    const names = Array.from({ length: 30 }, (_, i) => dailyChange(addDays(TODAY, i)).name);
    assert.equal(new Set(names).size, DAILY_CHANGES.length);
  });
});

test('jagged outlines never leave their box', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const numbers = jaggedOutline(160, 56, 5, seeded(seed)).match(/[\d.-]+/g)!.map(Number);
    assert.ok(numbers.every((n, i) => n >= 0 && n <= (i % 2 === 0 ? 160 : 56)));
  }
});
