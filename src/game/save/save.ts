// Everything the game remembers. What changes it is in update.ts.

import {
  type ItemId, ITEMS, levelOf, type Loadout, MERGE_COST, MERGE_LEVEL, type OwnedItems, STARTING_ITEMS,
  STARTING_LOADOUT, upgraded, type UpgradeKind,
} from '../items/items.ts';
import { canAfford, type Materials, upgradeCost } from '../items/materials.ts';
import type { Reward } from '../items/rewards.ts';
import type { BreakStyle } from '../study/breaks.ts';
import type { CalendarEvent } from '../study/calendar.ts';
import type { Task } from '../study/navigator.ts';
import type { LogEntry } from '../study/studyLog.ts';
import { type CircuitId, CIRCUITS } from '../world/circuits.ts';
import type { ClassId } from '../world/classes.ts';
import { DEFAULT_SETTINGS, type Settings } from './settings.ts';

export type Session = {
  startedAt: number;
  /** Moves later when a pause ends. */
  endsAt: number;
  minutes: number;
  pausedAt: number | null;
  pausesLeft: number;
};

/** Several sessions in a row, with a room to fight in after each. */
export type PulseRun = { minutes: number; total: number; done: number };

/**
 * locked: the next door needs a study session.
 * open: a session was finished and the fight behind the door hasn't been won yet. The seed decides
 *   which enemies are inside, and the minutes studied decide what it holds. `eased` counts how often
 *   it was made easier.
 * cleared: the fight is won and the player can collect what it left behind.
 */
export type Door =
  | { state: 'locked' }
  | { state: 'open'; class: ClassId; seed: number; minutes: number; eased: number }
  | { state: 'cleared'; reward: Reward };

export type Progress = { cleared: number[]; laps: number };

export type Save = {
  version: 2;
  circuit: CircuitId;
  /** The room being studied for, counting from 0. */
  room: number;
  progress: Record<CircuitId, Progress>;
  door: Door;
  session: Session | null;
  pulse: PulseRun | null;
  breakStyle: BreakStyle;
  /** Length of a fixed break, in minutes. */
  fixedBreak: number;
  breakEndsAt: number | null;

  cogs: number;
  materials: Materials;
  items: OwnedItems;
  loadout: Loadout;
  /** Items used up by merging. They don't turn up again. */
  merged: ItemId[];
  creatures: string[];
  /** Ids of the enemies beaten at least once. */
  beaten: string[];

  subjects: string[];
  subject: string | null;
  tasks: Task[];
  /** The task being worked on. */
  taskId: string | null;
  log: LogEntry[];
  calendar: Calendar | null;
  /** Calendar events that were finished or removed, so they don't come back. */
  dismissed: string[];
  /** Ids of the bounties already paid out. */
  claimed: string[];

  /** Ids of the apps to block while studying. */
  blockedApps: string[];
  settings: Settings;
  /** Pages with sections that were opened before. */
  visited: SectionPage[];
};

/** The pages whose first section is open the first time you see them, to show that sections open. */
export const SECTION_PAGES = [
  'gear weapons', 'gear armor', 'gear tools', 'codex weapons', 'codex armor', 'codex tools', 'codex creatures', 'codex enemies',
] as const;
export type SectionPage = (typeof SECTION_PAGES)[number];

/** A school calendar that tasks are read from. */
export type Calendar = {
  /** Anyone with this link can read the calendar, so it never leaves the phone. */
  url: string;
  syncedAt: number;
  /** Coming events that aren't something to hand in, which the player can add by hand. */
  others: CalendarEvent[];
};

const NO_PROGRESS: Progress = { cleared: [], laps: 0 };

export const NEW_SAVE: Save = {
  version: 2,
  circuit: 'starter',
  room: 0,
  progress: { starter: NO_PROGRESS, coolant: NO_PROGRESS, garden: NO_PROGRESS, dark: NO_PROGRESS },
  door: { state: 'locked' },
  session: null,
  pulse: null,
  breakStyle: 'fixed',
  fixedBreak: 10,
  breakEndsAt: null,
  cogs: 0,
  materials: {},
  items: STARTING_ITEMS,
  loadout: STARTING_LOADOUT,
  merged: [],
  creatures: [],
  beaten: [],
  subjects: [],
  subject: null,
  tasks: [],
  taskId: null,
  log: [],
  calendar: null,
  dismissed: [],
  claimed: [],
  blockedApps: [],
  settings: DEFAULT_SETTINGS,
  visited: [],
};

/** How often a session can be paused: once, and once more for every full hour. */
export const pausesFor = (minutes: number) => 1 + Math.floor(minutes / 60);

/** The time a task needs is set in steps of 15 minutes, up to 10 hours. */
export const TIME_STEP = 15;
export const MOST_TASK_MINUTES = 600;

/** The first circuit is always open. Beating a circuit's boss opens the one after it. */
export function isUnlocked(save: Save, id: CircuitId): boolean {
  const index = CIRCUITS.findIndex((circuit) => circuit.id === id);
  return index === 0 || save.progress[CIRCUITS[index - 1].id].laps > 0;
}

export function canUpgrade(save: Save, item: ItemId, kind: UpgradeKind): boolean {
  const upgrades = save.items[item];
  return !!upgrades && !!upgraded(item, upgrades, kind) && canAfford(save, upgradeCost(item, upgrades, kind));
}

export const canUpgradeAny = (save: Save, item: ItemId) =>
  canUpgrade(save, item, 'enhance') || canUpgrade(save, item, 'add');

/** An evolved item can be made once both of the items it needs are upgraded far enough, unless you have it already. */
export function canMerge(save: Save, into: ItemId): boolean {
  const { from } = ITEMS[into];
  return (
    isIdle(save) &&
    !(into in save.items) &&
    save.cogs >= MERGE_COST &&
    !!from?.every((id) => save.items[id] && levelOf(save.items[id]) >= MERGE_LEVEL)
  );
}

/** Not studying and not inside a room. */
export const isIdle = (save: Save) => save.door.state === 'locked' && !save.session;
