/** Where things sit on the Starter Circuit map, as drawn on the planning site. */
export const MAP_WIDTH = 400;
export const MAP_HEIGHT = 320;
export const ROOM_SIZE = 60;

export type MapRoom = { x: number; y: number; boss?: boolean };

/** The six rooms in the order they are opened. The last one leads back to the first. */
export const ROOMS: MapRoom[] = [
  { x: 80, y: 60 },
  { x: 200, y: 60 },
  { x: 320, y: 60 },
  { x: 320, y: 260 },
  { x: 200, y: 260 },
  { x: 80, y: 260, boss: true },
];

/** WIRES[i] joins room i to the next room. */
export const WIRES = [
  'M110 60h60',
  'M230 60h60',
  'M320 90v30l14 14v52l-14 14v30',
  'M290 260h-60',
  'M170 260h-60',
  'M80 230v-30l-14-14v-52l14-14v-30',
];

/**
 * The save counts rooms without end, and the circuit is a loop.
 * Returns the room's place on the map, from 0, and which lap it is, from 1.
 */
export function placeOnCircuit(room: number) {
  return {
    index: (room - 1) % ROOMS.length,
    lap: Math.floor((room - 1) / ROOMS.length) + 1,
  };
}
