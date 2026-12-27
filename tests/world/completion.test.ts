import assert from 'node:assert/strict';
import { test } from 'node:test';

import { EVOLVED_ITEMS, ITEMS, levelOf, maxLevel, MERGE_LEVEL } from '../../src/game/items/items.ts';
import { rollReward } from '../../src/game/items/rewards.ts';
import { canMerge, isUnlocked, NEW_SAVE, type Save } from '../../src/game/save/save.ts';
import { type Action, update } from '../../src/game/save/update.ts';
import { bountiesFor } from '../../src/game/study/bounties.ts';
import { dayOf } from '../../src/game/study/dates.ts';
import { type Circuit, CIRCUITS } from '../../src/game/world/circuits.ts';
import { dailyChange } from '../../src/game/world/daily.ts';
import { seeded } from '../helpers/seeded.ts';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const LEAST_HOURS = 65;

const missing = (save: Save, { loot }: Circuit) =>
  loot.filter((id) => !(id in save.items) && !save.merged.includes(id)).length;

const isFinished = (save: Save) => {
  const worn = Object.values(save.loadout);
  return (
    CIRCUITS.every((circuit) => save.progress[circuit.id].laps > 0 && missing(save, circuit) === 0) &&
    worn.length === 6 &&
    worn.every((id) => levelOf(save.items[id]) === maxLevel(id))
  );
};

/**
 * Hours of studying until every Circuit is beaten, every item is found and what you wear is fully upgraded.
 * This player wins every fight, goes where most items are missing and claims every bounty.
 */
function hoursToFinish(minutes: number, sessionsADay: number): number {
  const random = seeded(minutes);
  const morning = new Date(2027, 0, 4, 9).getTime();
  let save: Save = NEW_SAVE;
  let sessions = 0;
  const act = (action: Action) => {
    const before = save;
    save = update(save, action);
    return save !== before;
  };
  while (!isFinished(save) && sessions * minutes < 1000 * 60) {
    const now = morning + Math.floor(sessions / sessionsADay) * DAY + (sessions % sessionsADay) * (minutes + 10) * MINUTE;
    const open = CIRCUITS.filter(({ id }) => isUnlocked(save, id));
    const goal =
      open.find(({ id }) => save.progress[id].laps === 0) ?? open.sort((a, b) => missing(save, b) - missing(save, a))[0];
    const circuit = missing(save, goal) > 0 ? goal : open[sessions % open.length];
    act({ type: 'chooseCircuit', circuit: circuit.id });
    act({ type: 'addSubject', name: `Subject ${sessions % 3}` });
    act({ type: 'startSession', now, minutes, pulses: 1 });
    const end = now + minutes * MINUTE;
    act({ type: 'checkTimer', now: end });
    act({ type: 'winFight', reward: rollReward({ circuit, room: save.room, minutes }, dailyChange(dayOf(end)), save, random) });
    act({ type: 'leaveRoom' });
    sessions++;
    while (bountiesFor(save.log, dayOf(end), save.claimed).some(({ id }) => act({ type: 'claimBounty', id, now: end })));
    while (spend(save, act));
  }
  return (sessions * minutes) / 60;
}

/** Wears evolved gear, and upgrades that and what it is made from, cheapest first. */
function spend(save: Save, act: (action: Action) => boolean): boolean {
  const merge = EVOLVED_ITEMS.find(({ id }) => canMerge(save, id));
  if (merge) return act({ type: 'merge', into: merge.id });
  const evolved = EVOLVED_ITEMS.filter(({ id }) => id in save.items);
  const better = evolved.find(({ slot }) => !ITEMS[save.loadout[slot]!]?.from);
  if (better) return act({ type: 'equip', item: better.id });
  const next = EVOLVED_ITEMS.find((item) => !evolved.some(({ slot }) => slot === item.slot) && item.from!.every((id) => id in save.items));
  const halves = (next?.from ?? []).filter((id) => levelOf(save.items[id]) < MERGE_LEVEL);
  return [...halves, ...Object.values(save.loadout)]
    .sort((a, b) => levelOf(save.items[a]) - levelOf(save.items[b]))
    .some((item) => act({ type: 'upgrade', item, kind: 'enhance' }) || act({ type: 'upgrade', item, kind: 'add' }));
}

for (const [minutes, sessionsADay] of [[25, 4], [40, 3], [60, 2], [90, 2], [120, 2], [300, 1]]) {
  test(`finishing the game takes at least ${LEAST_HOURS} hours in sessions of ${minutes} minutes`, (t) => {
    const hours = hoursToFinish(minutes, sessionsADay);
    t.diagnostic(`${Math.round(hours)} hours`);
    assert.ok(hours >= LEAST_HOURS, `${hours} hours`);
    assert.ok(hours < 400, `${hours} hours`);
  });
}
