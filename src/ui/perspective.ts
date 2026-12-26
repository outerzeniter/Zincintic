// Turns places on the floor into places on the screen. Everything in a fight is flat, but the floor
// gets narrower towards the back, and whoever stands there gets smaller.

import { COLUMNS, ROWS, type Tile } from '../game/board.ts';

/** How big things are at the back wall. They are 1 at the front edge. */
const BACK_SCALE = 0.62;
/** Where feet go inside a tile, from its back edge to its front edge. */
const FEET = 0.72;

export type Floor = { width: number; top: number; height: number };

export type Spot = { x: number; y: number; scale: number };

/** Rows and columns count from the back left corner and can have fractions. */
export function spotAt(floor: Floor, column: number, row: number): Spot {
  const depth = row / ROWS;
  const scale = 1 / (1 / BACK_SCALE + (1 - 1 / BACK_SCALE) * depth);
  return {
    x: floor.width * (0.5 + (column / COLUMNS - 0.5) * scale),
    y: floor.top + (floor.height * (scale - BACK_SCALE)) / (1 - BACK_SCALE),
    scale,
  };
}

export const feetAt = (floor: Floor, { column, row }: Tile) => spotAt(floor, column + 0.5, row + FEET);

/** The four corners of a tile, a little inside its edges. */
export function cornersOf(floor: Floor, { column, row }: Tile, inset: number): Spot[] {
  return [
    spotAt(floor, column + inset, row + inset),
    spotAt(floor, column + 1 - inset, row + inset),
    spotAt(floor, column + 1 - inset, row + 1 - inset),
    spotAt(floor, column + inset, row + 1 - inset),
  ];
}
