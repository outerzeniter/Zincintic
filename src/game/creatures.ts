// Creatures don't fight. They are scanned after a room is cleared.
// Their pictures are in src/art/creatures.ts under the same id.

import type { CircuitId } from './circuits.ts';

export type Creature = { id: string; name: string; circuit: CircuitId; note: string };

export const CREATURES: Creature[] = [
  { id: 'copper-moth', name: 'Copper Moth', circuit: 'starter', note: 'Drawn to anything that hums.' },
  { id: 'fuse-mouse', name: 'Fuse Mouse', circuit: 'starter', note: 'Sleeps in blown fuses because they are still warm.' },
  { id: 'solder-snail', name: 'Solder Snail', circuit: 'starter', note: 'Its silver trail mends broken wires.' },
  { id: 'chip-crab', name: 'Chip Crab', circuit: 'starter', note: 'Wears an old processor as a shell.' },
  { id: 'vent-penguin', name: 'Vent Penguin', circuit: 'coolant', note: 'Slides everywhere and is never late.' },
  { id: 'pipe-eel', name: 'Pipe Eel', circuit: 'coolant', note: 'Longer than the pipe it lives in.' },
  { id: 'ice-jelly', name: 'Ice Jelly', circuit: 'coolant', note: 'Clear enough to read through.' },
  { id: 'leaf-gecko', name: 'Leaf Gecko', circuit: 'garden', note: 'Hides on circuit boards, since they are green too.' },
  { id: 'root-owl', name: 'Root Owl', circuit: 'garden', note: 'Has permission to go anywhere.' },
  { id: 'moss-cat', name: 'Moss Cat', circuit: 'garden', note: 'Grew here. Naps here.' },
  { id: 'glow-fish', name: 'Glow Fish', circuit: 'dark', note: 'The only light in some rooms.' },
  { id: 'echo-bat', name: 'Echo Bat', circuit: 'dark', note: 'Repeats the last thing you studied.' },
  { id: 'lamp-toad', name: 'Lamp Toad', circuit: 'dark', note: 'Blinks once for yes.' },
];
