// Turns places on the floor into places on the screen. Everything in a fight is flat, but the floor
// gets narrower towards the back, and whoever stands there gets smaller. In rooms that are too big
// for the screen, the view follows you around.

import type { Size, Tile } from '../../game/fight/board.ts';

/** How big things are at the back of the view. They are 1 at its front edge. */
const BACK_SCALE = 0.62;
/** Where feet go inside a tile, from its back edge to its front edge. */
const FEET = 0.72;
/** The most of a room that fits on the screen. */
const WIDEST: Size = { columns: 6, rows: 5 };
/** Rows shown in front of you, so you can step back. */
const ROWS_IN_FRONT = 1;

/** The back left corner of what is on the screen. Has fractions while it moves. */
export type Corner = { column: number; row: number };

export type Floor = { width: number; top: number; height: number; corner: Corner; view: Size };

export type Spot = { x: number; y: number; scale: number };

export const viewOf = ({ columns, rows }: Size): Size => ({
  columns: Math.min(columns, WIDEST.columns),
  rows: Math.min(rows, WIDEST.rows),
});

const clamp = (value: number, most: number) => Math.max(0, Math.min(value, most));

/** Where the view goes for someone on this tile. It never leaves the room. */
export function cornerFor(size: Size, { column, row }: Tile): Corner {
  const view = viewOf(size);
  return {
    column: clamp(column + 0.5 - view.columns / 2, size.columns - view.columns),
    row: clamp(row + 1 + ROWS_IN_FRONT - view.rows, size.rows - view.rows),
  };
}

const scaleAt = (depth: number) => 1 / (1 / BACK_SCALE + (1 - 1 / BACK_SCALE) * depth);

/** Rows and columns count from the back left corner of the room and can have fractions. */
export function spotAt({ width, top, height, corner, view }: Floor, column: number, row: number): Spot {
  const scale = scaleAt((row - corner.row) / view.rows);
  return {
    x: width * (0.5 + ((column - corner.column) / view.columns - 0.5) * scale),
    y: top + (height * (scale - BACK_SCALE)) / (1 - BACK_SCALE),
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

/** Whether any of a tile is on the screen. */
export function isOnScreen(floor: Floor, tile: Tile): boolean {
  const { corner, view, width } = floor;
  if (tile.row <= corner.row - 1 || tile.row >= corner.row + view.rows) return false;
  const [backLeft, backRight, frontRight, frontLeft] = cornersOf(floor, tile, 0);
  return Math.max(backRight.x, frontRight.x) > 0 && Math.min(backLeft.x, frontLeft.x) < width;
}

/** Such as "Behind you", for someone standing where the screen doesn't reach. */
export function offScreen(size: Size, you: Tile, tile: Tile): string | null {
  const floor = { width: 1, top: 0, height: 1, corner: cornerFor(size, you), view: viewOf(size) };
  const { x } = feetAt(floor, tile);
  if (tile.row >= floor.corner.row + floor.view.rows) return 'Behind you';
  if (x < 0) return 'Off to the left';
  return x > 1 ? 'Off to the right' : null;
}
