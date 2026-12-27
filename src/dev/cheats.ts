// What the Dev Mode menu can do to a save. None of this is in the normal app.

import { ENEMIES } from '../game/fight/enemies.ts';
import { ITEMS, maxLevel, NOT_UPGRADED, upgraded, type Upgrades } from '../game/items/items.ts';
import { MATERIALS } from '../game/items/materials.ts';
import type { Save } from '../game/save/save.ts';
import { CIRCUITS, type CircuitId } from '../game/world/circuits.ts';
import { classById, type ClassId } from '../game/world/classes.ts';
import { CREATURES } from '../game/world/creatures.ts';

const MANY_PARTS = 99_999;
const MANY_MATERIALS = 999;

export function giveParts(save: Save): Save {
  const materials = Object.fromEntries(MATERIALS.map(({ id }) => [id, MANY_MATERIALS]));
  return { ...save, parts: MANY_PARTS, materials };
}

/** Every Circuit, item, creature and enemy, with plenty of parts. Items start at level 1. */
export function unlockEverything(save: Save): Save {
  const progress = { ...save.progress };
  for (const { id } of CIRCUITS) progress[id] = { ...progress[id], laps: Math.max(1, progress[id].laps) };
  const items = Object.fromEntries(Object.keys(ITEMS).map((id) => [id, save.items[id] ?? NOT_UPGRADED]));
  return {
    ...giveParts(save),
    progress,
    items,
    merged: [],
    creatures: CREATURES.map(({ id }) => id),
    beaten: Object.keys(ENEMIES),
  };
}

export function upgradeEverything(save: Save): Save {
  const items = Object.fromEntries(Object.keys(save.items).map((id) => [id, fullyUpgraded(id)]));
  return { ...save, items };
}

function fullyUpgraded(id: string): Upgrades {
  let upgrades = NOT_UPGRADED;
  for (let i = 1; i < maxLevel(id); i++) {
    upgrades = upgraded(id, upgrades, 'enhance') ?? upgraded(id, upgrades, 'add')!;
  }
  return upgrades;
}

/** Ends the running timer as if all of it had passed. */
export function finishTimer(save: Save, now: number): Save {
  return save.session ? { ...save, session: { ...save.session, pausedAt: null, endsAt: now } } : save;
}

/** Walks straight into any room. The seed decides which group of enemies is inside. */
export function openRoomNow(save: Save, circuit: CircuitId, room: number, classId: ClassId, seed: number): Save {
  const { from: minutes } = classById(classId);
  const progress = save.progress[circuit];
  return {
    ...save,
    circuit,
    room,
    session: null,
    pulse: null,
    progress: { ...save.progress, [circuit]: { ...progress, cleared: progress.cleared.filter((id) => id !== room) } },
    door: { state: 'open', class: classId, seed, minutes, eased: 0 },
  };
}

export const leaveFight = (save: Save): Save => ({ ...save, door: { state: 'locked' } });

/** Adds a finished session to the log, for trying out bounties and the run log. */
export function logSession(save: Save, minutes: number, now: number): Save {
  const entry = {
    endedAt: now,
    minutes,
    subject: save.subject ?? 'Dev Mode',
    task: null,
    circuit: save.circuit,
    room: save.room,
    beaten: ['Test enemy'],
  };
  return { ...save, log: [...save.log, entry] };
}

export const resetBounties = (save: Save): Save => ({ ...save, claimed: [] });
