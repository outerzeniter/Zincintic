// The pictures of everything that stands in a room, by the ids in src/game/fight/props.ts.
// `worn` is shown once something took a hit but still stands. How to edit them: README.md in this folder.

import type { PropId } from '../game/fight/props.ts';
import { type Art, flickering, type Tints } from './art.ts';

type PropArt = { art: Art; worn?: Art };

const tank = (mark: string, tints: Tints): Art =>
  flickering(
    String.raw`
  _____
 (_____)
 | ${mark}${mark}${mark} |
 |${mark}${mark}!${mark}${mark}|
 | ${mark}${mark}${mark} |
 (_____)
`,
    mark,
    tints,
  );

export const PROP_ART: Record<PropId, PropArt> = {
  crate: {
    art: flickering(
      String.raw`
 _________
|\_______/|
| |o ===| |
| |o ===| |
| |o ===| |
|/_______\|
`,
      'o',
      { block: 'o' },
    ),
    worn: flickering(
      String.raw`
 ____ ____
|\__/ \__/|
| |o /==| |
| |x \ =| |
| |o =/ | |
|/___\___\|
`,
      'o',
      { block: 'o', hot: 'x' },
    ),
  },
  battery: {
    art: flickering(
      String.raw`
   _
 _| |_
|  *  |
| *** |
|__*__|
`,
      '*',
      { shock: '*' },
    ),
  },
  'repair-kit': {
    art: flickering(
      String.raw`
  .---.
 _|___|_
|   +   |
| +++++ |
|___+___|
`,
      '+',
      { heal: '+*' },
    ),
  },
  'data-chip': {
    art: flickering(
      String.raw`
 _|_|_|_
-|  :  |-
-| ::: |-
-|__:__|-
  | | |
`,
      ':',
      { cold: ':.' },
    ),
  },
  'fuel-cell': { art: tank('*', { hot: '*+', shock: '!' }) },
  'coolant-tank': { art: tank('~', { cold: '~-', shock: '!' }) },
  'spore-pod': { art: tank('o', { poison: 'oO', shock: '!' }) },
  'void-cell': { art: tank(':', { void: ':.', shock: '!' }) },
};
