import type { EnemyId, Rank } from '../fight/enemies.ts';
import type { PropId } from '../fight/props.ts';
import type { ItemId } from '../items/items.ts';
import { COOLANT } from './circuitList/coolant.ts';
import { DARK } from './circuitList/dark.ts';
import { GARDEN } from './circuitList/garden.ts';
import { STARTER } from './circuitList/starter.ts';

/** Every map is drawn on a sheet this size, whatever its layout. */
export const MAP_WIDTH = 400;
export const MAP_HEIGHT = 320;
export const ROOM_SIZE = 60;

export type Room = {
  x: number;
  y: number;
  enemies: EnemyId[];
  /** Other groups that can turn up here instead. */
  others?: EnemyId[][];
  /** Who comes in once they are all beaten. */
  guard?: Rank;
  /** A dead end that always holds an item and twice the cogs. */
  treasure?: boolean;
};

export type Wire = {
  from: number;
  to: number;
  /** An SVG path, when the wire shouldn't be a plain line with one bend. */
  path?: string;
  /** Drawn on the map, but doesn't lead anywhere. */
  decoration?: boolean;
};

export type CircuitId = 'starter' | 'coolant' | 'garden' | 'dark';

export type Circuit = {
  id: CircuitId;
  name: string;
  intro: string;
  /** Room 0 is always the way in. */
  rooms: Room[];
  wires: Wire[];
  /** Items that can drop here. */
  loot: ItemId[];
  /** How rich its rooms are. The cogs and materials they hold are multiplied by this. */
  richness: number;
  /**
   * What stands in its rooms. Each part of a room gets every one of `always`, one of `sometimes` and one
   * of `special`, which are only found here.
   */
  props: { always: PropId[]; sometimes: PropId[]; special: PropId[][] };
  /** Each step slides on until something is in the way. */
  slick?: boolean;
  /** Who joins the enemies in bigger rooms, in turn. */
  joining: EnemyId[];
  /** Rooms stay off the map until you clear one next to them. */
  hidden?: boolean;
  /** Shows the study chip in the middle of the map. */
  chip?: boolean;
};

/** In the order they unlock. Beating a boss opens the next one. */
export const CIRCUITS: Circuit[] = [STARTER, COOLANT, GARDEN, DARK];

export function circuitById(id: CircuitId): Circuit {
  return CIRCUITS.find((circuit) => circuit.id === id)!;
}

/** Rooms that can be opened next: the way in, then anything a cleared room leads to. */
export function openableRooms(circuit: Circuit, cleared: number[]): number[] {
  if (cleared.length === 0) return [0];
  const reached = circuit.wires
    .filter((wire) => !wire.decoration && cleared.includes(wire.from))
    .map((wire) => wire.to);
  return [...new Set(reached)].filter((room) => !cleared.includes(room)).sort((a, b) => a - b);
}

/** Rooms shown on the map. */
export function visibleRooms(circuit: Circuit, cleared: number[]): number[] {
  if (!circuit.hidden) return circuit.rooms.map((_, index) => index);
  return [...cleared, ...openableRooms(circuit, cleared)];
}

export function wirePath(circuit: Circuit, wire: Wire): string {
  if (wire.path) return wire.path;
  const a = circuit.rooms[wire.from];
  const b = circuit.rooms[wire.to];
  const half = ROOM_SIZE / 2;
  const right = Math.sign(b.x - a.x);
  const down = Math.sign(b.y - a.y);
  if (down === 0) return `M${a.x + right * half} ${a.y}H${b.x - right * half}`;
  if (right === 0) return `M${a.x} ${a.y + down * half}V${b.y - down * half}`;
  // Leave through the side, run diagonally at the end, and enter from above or below.
  const turn = 14;
  return `M${a.x + right * half} ${a.y}H${b.x - right * turn}L${b.x} ${a.y + down * turn}V${b.y - down * half}`;
}
