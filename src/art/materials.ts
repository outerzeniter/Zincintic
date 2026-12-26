// Small pictures of the special parts, one for each entry in src/game/materials.ts. Edited like
// src/art/enemies.ts. About 9 characters wide and 4 lines tall looks best.

import type { MaterialId } from '../game/materials.ts';
import type { Art } from './art.ts';

export const MATERIAL_ART: Record<MaterialId, Art> = {
  wire: {
    tints: { power: '~()' },
    frames: [
      String.raw`
  .~~~~.
 ( (~~) )
  '~~~~'~~=
`,
    ],
  },
  capacitor: {
    tints: { shock: '+' },
    frames: [
      String.raw`
  .---.
  | + |
  |___|
   | |
`,
    ],
  },
  solder: {
    tints: { hot: '*' },
    frames: [
      String.raw`
   \ *
  .-\-.
 (=====)
  '---'
`,
    ],
  },
  resistor: {
    tints: { hot: '#', shock: ':' },
    frames: [
      String.raw`
   _____
--|#:#:#|--
   -----
`,
    ],
  },
  coolant: {
    tints: { cold: '~*' },
    frames: [
      String.raw`
   [=]
  /   \
 |~*~~~|
 '-----'
`,
    ],
  },
  'thermal-paste': {
    tints: { cold: '.', hot: '#' },
    frames: [
      String.raw`
  ______
 |####  >=.
 |____  > ..
`,
    ],
  },
  'bio-gel': {
    tints: { poison: '%o' },
    frames: [
      String.raw`
  .---.
 ( %o% )
 (o%%o%)
  '---'
`,
    ],
  },
  photodiode: {
    tints: { shock: '/' },
    frames: [
      String.raw`
  / /
  .-.
  |_|
  | |
`,
    ],
  },
  'dark-fiber': {
    tints: { void: '.:' },
    frames: [
      String.raw`
 =====.:
 ======.:
 =====.:
`,
    ],
  },
  'flash-chip': {
    tints: { void: '#' },
    frames: [
      String.raw`
 -|---|-
 -|###|-
 -|###|-
 -|---|-
`,
    ],
  },
};
