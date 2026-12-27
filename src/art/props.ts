// The pictures of everything that stands in a room, by the ids in src/game/fight/props.ts.
// `worn` is shown once something took a hit but still stands. How to edit them: README.md in this folder.

import type { PropId } from '../game/fight/props.ts';
import { type Art, flickering, type Tint, type Tints } from './art.ts';

type PropArt = {
  art: Art;
  worn?: Art;
  /** The color of the line around it, and of the floor its effect reaches. */
  glow?: Tint;
};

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
  'fuel-cell': { art: tank('*', { hot: '*+', shock: '!' }), glow: 'hot' },
  'coolant-tank': { art: tank('~', { cold: '~-', shock: '!' }), glow: 'cold' },
  'spore-pod': { art: tank('o', { poison: 'oO', shock: '!' }), glow: 'poison' },
  'void-cell': { art: tank(':', { void: ':.', shock: '!' }), glow: 'void' },
  'tesla-coil': {
    art: flickering(
      String.raw`
  z .-. z
 z (===) z
   (===)
    |#|
    |#|
  __|#|__
 |_______|
`,
      'z=',
      { shock: 'z=' },
    ),
    glow: 'shock',
  },
  amplifier: {
    art: flickering(
      String.raw`
 _________
|  .---.  |
| ( (O) ) |
|  '---'  |
| ||:|:|| |
| :||:||: |
|_________|
`,
      'O:|',
      { power: 'O:' },
    ),
    glow: 'block',
  },
  'coolant-vat': {
    art: flickering(
      String.raw`
  _______
 (~~~~~~~)
 |'-----'|
 |* ~~~ *|
 | ~~*~~ |
 |* ~~~ *|
 (_______)
`,
      '~*',
      { cold: '~*' },
    ),
    glow: 'cold',
  },
  'ice-pylon': {
    glow: 'cold',
    art: flickering(
      String.raw`
     .
    /*\
   /* *\
   |*|*|
  /| * |\
 / |*|*| \
/__|___|__\
`,
      '*',
      { cold: '*' },
    ),
  },
  'bio-reactor': {
    art: flickering(
      String.raw`
  .-----.
 /  o +  \
|  + O o  |
| o  +  + |
|  O  o   |
 \_______/
 |=|___|=|
`,
      'o+O',
      { heal: 'o+O' },
    ),
    glow: 'heal',
  },
  'thorn-hedge': {
    art: flickering(
      String.raw`
 \ | \|/ | /
--\@/-|-\@/--
 >-@--@--@-<
--/@\-|-/@\--
 >-@--@--@-<
 / | /|\ | \
`,
      '@',
      { poison: '@', power: '<>' },
    ),
    glow: 'poison',
  },
  'gravity-well': {
    art: flickering(
      String.raw`
   .-----.
 .' .---. '.
/  / .-. \  \
| | ( @ ) | |
\  \ '-' /  /
 '. '---' .'
   '-----'
`,
      '@.',
      { void: '@.' },
    ),
    glow: 'void',
  },
  'phase-gate': {
    glow: 'void',
    art: flickering(
      String.raw`
  .-----.
 / : : : \
| : : : : |
| : : : : |
| : : : : |
|_:_:_:_:_|
[=========]
`,
      ':=',
      { void: ':', cold: '=' },
    ),
  },
};
