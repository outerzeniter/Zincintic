// The floor of a room: a grid you and the enemies stand on. Row 0 is the back, the last row is the
// front, where you start.

import type { Random } from './fight.ts';

export const COLUMNS = 5;
export const ROWS = 4;

export type Tile = { column: number; row: number };

export const START: Tile = { column: 2, row: ROWS - 1 };

export const TILES: Tile[] = Array.from({ length: COLUMNS * ROWS }, (_, index) => ({
  column: index % COLUMNS,
  row: Math.floor(index / COLUMNS),
}));

export const isSame = (a: Tile, b: Tile) => a.column === b.column && a.row === b.row;

const isOnBoard = ({ column, row }: Tile) => column >= 0 && column < COLUMNS && row >= 0 && row < ROWS;

/** How many tiles apart, counting a diagonal as one. */
export const distance = (a: Tile, b: Tile) =>
  Math.max(Math.abs(a.column - b.column), Math.abs(a.row - b.row));

/** Steps go straight, never diagonally. */
export const DIRECTIONS: Tile[] = [
  { column: 0, row: -1 },
  { column: 1, row: 0 },
  { column: 0, row: 1 },
  { column: -1, row: 0 },
];

/** The next tile that way, or undefined at the edge. */
export function nextTile(from: Tile, direction: Tile): Tile | undefined {
  const tile = { column: from.column + direction.column, row: from.row + direction.row };
  return isOnBoard(tile) ? tile : undefined;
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
  /** The whole room. Only cover and block help. */
  room: () => true,
} satisfies Record<string, (tile: Tile, center: Tile) => boolean>;

export type Area = keyof typeof AREAS;

export const isInArea = (area: Area, center: Tile, tile: Tile) => AREAS[area](tile, center);

/** Where each enemy starts, by how many there are. */
const ENEMY_COLUMNS = [[2], [1, 3], [0, 2, 4], [0, 1, 3, 4], [0, 1, 2, 3, 4]];

export const placeEnemies = (count: number, random: Random): Tile[] =>
  ENEMY_COLUMNS[count - 1].map((column) => ({
    column,
    row: Math.floor(random() * 2),
  }));
