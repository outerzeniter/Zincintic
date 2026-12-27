// The traps you put down, by the id of the item they come from. They lie on the floor, so keep them low.
// How to edit them: README.md in this folder.

import type { ItemId } from '../game/items/items.ts';
import { type Art, flickering, type Tint } from './art.ts';

type TrapArt = {
  art: Art;
  /** The color of the line around it, and of the floor it reaches. */
  glow: Tint;
};

export const TRAP_ART: Record<ItemId, TrapArt> = {
  'snare-mine': {
    glow: 'hot',
    art: flickering(
      String.raw`
     *
  .-===-.
 /_/_|_\_\
(_________)
`,
      '*',
      { hot: '*' },
    ),
  },
  'shock-tile': {
    glow: 'shock',
    art: flickering(
      String.raw`
  z   z   z
   _______
  / z / z/
 /_z_/_z/
/_______/ z
`,
      'z',
      { shock: 'z' },
    ),
  },
  'foam-canister': {
    glow: 'block',
    art: flickering(
      String.raw`
    _[]
   |  |o
 oO|  |Oo
oOo|__|oOo
OoOoOoOoOo
`,
      'oO',
      { block: 'oO' },
    ),
  },
  'seed-trap': {
    glow: 'poison',
    art: flickering(
      String.raw`
  &  .  &
   \ | /
/\/\/|\/\/\
\  @ @ @  /
 '-------'
`,
      '@&.',
      { poison: '@.', heal: '&' },
    ),
  },
  'ice-trap': {
    glow: 'cold',
    art: flickering(
      String.raw`
   ^     ^
  /*\ ^ /*\
 /* */*\* *\
'-----------'
`,
      '*',
      { cold: '*^' },
    ),
  },
  tripwire: {
    glow: 'power',
    art: flickering(
      String.raw`
 _         _
|o|-------|o|
| |  (!)  | |
|_|-------|_|
`,
      '-!',
      { power: '-!' },
    ),
  },
};
