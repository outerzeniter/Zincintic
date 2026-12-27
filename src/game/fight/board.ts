// The floor of a room: a grid you and the enemies stand on. Row 0 is the back, the last row is the
// front, where you start.

import type { Random } from './fight.ts';

export type Size = { columns: number; rows: number };

export type Tile = { column: number; row: number };

/** The smallest room. Harder ones are bigger, see classes.ts. */
export const SMALL: Size = { columns: 5, rows: 4 };

export const startTile = ({ columns, rows }: Size): Tile => ({
  column: Math.floor(columns / 2),
  row: rows - 1,
});

export const tilesOf = ({ columns, rows }: Size): Tile[] =>
  Array.from({ length: columns * rows }, (_, index) => ({
    column: index % columns,
    row: Math.floor(index / columns),
  }));

export const keyOf = ({ column, row }: Tile) => `${column},${row}`;

export const isSame = (a: Tile, b: Tile) => a.column === b.column && a.row === b.row;

const isOnBoard = ({ columns, rows }: Size, { column, row }: Tile) =>
  column >= 0 && column < columns && row >= 0 && row < rows;

/** How many tiles apart, counting a diagonal as one. */
export const distance = (a: Tile, b: Tile) =>
  Math.max(Math.abs(a.column - b.column), Math.abs(a.row - b.row));

/** Whether you can see a tile through the fog. Whoever stands there can see you just as well. */
export const canSee = ({ tile, sight }: { tile: Tile; sight: number | null }, other: Tile) =>
  sight === null || distance(tile, other) <= sight;

/** Steps go straight, never diagonally. */
export const DIRECTIONS: Tile[] = [
  { column: 0, row: -1 },
  { column: 1, row: 0 },
  { column: 0, row: 1 },
  { column: -1, row: 0 },
];

/** The next tile that way, or undefined at the edge. */
export function nextTile(size: Size, from: Tile, direction: Tile): Tile | undefined {
  const tile = { column: from.column + direction.column, row: from.row + direction.row };
  return isOnBoard(size, tile) ? tile : undefined;
}

const inStraightLine = (a: Tile, b: Tile) =>
  Math.abs(a.column - b.column) + Math.abs(a.row - b.row) <= 1;

/** The tiles an attack hits, compared to the tile it is aimed at. To add a shape, add a line here. */
const AREAS = {
  /** The tile and the four next to it. */
  cross: inStraightLine,
  /** From the back wall to the front. */
  line: (tile, center) => tile.column === center.column,
  /** From the left wall to the right. */
  row: (tile, center) => tile.row === center.row,
  /** Three by three tiles. */
  square: (tile, center) => distance(tile, center) <= 1,
  /** Every tile around the one it is aimed at, but not that one: stay where you are. */
  ring: (tile, center) => distance(tile, center) === 1,
  /** Every other tile, like a chess board. One step gets you off it. */
  checkers: (tile, center) => (tile.column + tile.row - center.column - center.row) % 2 === 0,
  /** The whole room. Only cover and block help. */
  room: () => true,
} satisfies Record<string, (tile: Tile, center: Tile) => boolean>;

export type Area = keyof typeof AREAS;

export const isInArea = (area: Area, center: Tile, tile: Tile) => AREAS[area](tile, center);

/** Spreads enemies out from left to right, in the back half of the room. */
export function placeEnemies(size: Size, count: number, random: Random): Tile[] {
  const share = size.columns / count;
  return Array.from({ length: count }, (_, index) => ({
    column: Math.floor((index + 0.5) * share),
    row: Math.floor(random() * Math.floor(size.rows / 2)),
  }));
}
