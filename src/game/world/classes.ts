import { type Size, SMALL } from '../fight/board.ts';

/** Longer sessions open tougher rooms. What a room holds depends on the exact time: see rewards.ts. */
export type ClassId = 'spark' | 'charge' | 'surge' | 'overload';

export type SessionClass = {
  id: ClassId;
  name: string;
  /** Shortest session, in minutes, that reaches this class. */
  from: number;
  room: string;
  /** What enemy health and damage are multiplied by. */
  health: number;
  damage: number;
  /** How many enemies carry extra gear. */
  gear: number;
  /** How many more or fewer enemies there are. A boss still turns up after them. */
  extraEnemies: number;
  size: Size;
  /** How many tiles everyone can see. Left out for rooms without fog. */
  sight?: number;
};

export const CLASSES: SessionClass[] = [
  {
    id: 'spark', name: 'Spark', from: 5, room: 'a small room', health: 0.75, damage: 0.8, gear: 0,
    extraEnemies: -1, size: SMALL,
  },
  {
    id: 'charge', name: 'Charge', from: 25, room: 'a regular room', health: 1, damage: 1, gear: 1,
    extraEnemies: 0, size: { columns: 6, rows: 5 },
  },
  {
    id: 'surge', name: 'Surge', from: 50, room: 'a big room with fog', health: 1, damage: 1, gear: 2,
    extraEnemies: 1, size: { columns: 7, rows: 7 }, sight: 4,
  },
  {
    id: 'overload', name: 'Overload', from: 90, room: 'a huge room with fog', health: 1.05, damage: 1.05, gear: 3,
    extraEnemies: 2, size: { columns: 9, rows: 8 }, sight: 4,
  },
];

export function classFor(minutes: number): SessionClass {
  return CLASSES.findLast(({ from }) => minutes >= from) ?? CLASSES[0];
}

export function classById(id: ClassId): SessionClass {
  return CLASSES.find((entry) => entry.id === id)!;
}

/** The class below, for players who can't beat the room they opened. */
export function easierClass(id: ClassId): SessionClass | undefined {
  return CLASSES[CLASSES.findIndex((entry) => entry.id === id) - 1];
}
