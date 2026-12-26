/** Longer sessions move up a class, which opens a tougher room with better loot. */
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
  /** What the parts from a fight are multiplied by. */
  parts: number;
  /** Chance of finding each item, from 0 to 1, and how many can be found. */
  dropChance: number;
  drops: number;
  /** How many enemies carry extra gear. */
  gear: number;
};

export const CLASSES: SessionClass[] = [
  { id: 'spark', name: 'Spark', from: 1, room: 'a small room', health: 0.75, damage: 0.8, parts: 0.5, dropChance: 0.35, drops: 1, gear: 0 },
  { id: 'charge', name: 'Charge', from: 25, room: 'a regular room', health: 1, damage: 1, parts: 1, dropChance: 0.7, drops: 1, gear: 1 },
  { id: 'surge', name: 'Surge', from: 50, room: 'a tougher room with better loot', health: 1.15, damage: 1.15, parts: 1.75, dropChance: 1, drops: 1, gear: 2 },
  { id: 'overload', name: 'Overload', from: 90, room: 'an elite room', health: 1.3, damage: 1.25, parts: 2.5, dropChance: 1, drops: 2, gear: 3 },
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
