import type { Wire } from '../circuits.ts';

/** Wires from each room to the next. */
export const line = (...rooms: number[]): Wire[] =>
  rooms.slice(1).map((to, index) => ({ from: rooms[index], to }));
