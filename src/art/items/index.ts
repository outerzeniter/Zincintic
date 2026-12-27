// The pictures on cards and item pages, by the item's id. Weapons, armor and tools have a file each, and
// evolved items and clocks are here. An item without a picture uses the one of its class. The characters
// listed under `glow` or `tints` flicker by themselves. How to edit them: README.md in src/art.

import type { Tints } from '../art.ts';
import { ARMOR_ART } from './armor.ts';
import { TOOL_ART } from './tools.ts';
import { WEAPON_ART } from './weapons.ts';

export type ItemPicture = {
  picture: string;
  /** Characters that take the color of what the item does, such as red for burn. */
  glow?: string;
  /** Characters that always have the same color. */
  tints?: Tints;
};

export const CLASS_ART: Record<string, ItemPicture> = {
  Swords: {
    glow: ':',
    picture: String.raw`
           /\
          /:/
         /:/
        /:/
    \  /:/
     \/:/
     /\/
    /\ \
   (_)
`,
  },
  Spears: {
    glow: '*',
    picture: String.raw`
         /\
        <**>
         \/
        /
       /
      /
     /
`,
  },
  Bows: {
    glow: '->',
    picture: String.raw`
    __
      \  |
   ----\-|->
  |     ||
   ----/-|->
    __/  |
`,
  },
  Hammers: {
    glow: '#',
    picture: String.raw`
  .--------.
  |########|
  |########|
  '---||---'
      ||
      ||
      ||
`,
  },
  Daggers: {
    glow: ':',
    picture: String.raw`
      /\
     |::|
     |::|
     |::|
    '-||-'
      []
`,
  },
  Blasters: {
    glow: '*#=',
    picture: String.raw`
   ___________  *
  |___________)=
  |  |[#]|      *
  |  |---'
  |__|
`,
  },
  Flails: {
    glow: '#*',
    picture: String.raw`
        \|/
   o-o-(###)-
  o     /|\
  |
  |
  |
`,
  },
  Whips: {
    glow: '*',
    picture: String.raw`
     .---.
    /  *  \
   |  (_   |
    \   ) / *
   __'-' /
  |_____/ *
`,
  },
  Staffs: {
    glow: '*O',
    picture: String.raw`
  *  \ | /  *
    --(O)--
  *  / | \  *
       |
       |
       |
`,
  },
  Helmets: {
    glow: '=',
    picture: String.raw`
    .-----.
   /       \
  |  _____  |
  | |=====| |
  |  \___/  |
   \_______/
`,
  },
  Chestplates: {
    glow: '*',
    picture: String.raw`
  .--.   .--.
  |  \___/  |
  |\   |   /|
   |---*---|
   |   |   |
   \___|___/
`,
  },
  Gauntlets: {
    glow: '=',
    picture: String.raw`
    _ _ _
   | | | |_
   | | | | |
   |       |
   \_______/
   |=======|
`,
  },
  Boots: {
    glow: '=',
    picture: String.raw`
    ____
   |    |
   |====|
   |    |___
   |        \
   |_________)
`,
  },
  Drones: {
    glow: 'o+',
    picture: String.raw`
  ==+==   ==+==
     \_____/
    /  (o)  \
    \_______/
      |   |
`,
  },
  Shields: {
    glow: ':',
    picture: String.raw`
   _________
  |::::|::::|
  |::--+--::|
  |::::|::::|
   \:::|:::/
    '--v--'
`,
  },
  Scanners: {
    glow: ')o:',
    picture: String.raw`
   .-------.
   | ) ) ) |
   | ) ) o |
   |_______|
   | :: :: |
   '-------'
`,
  },
  Traps: {
    glow: '*=',
    picture: String.raw`
    /\/\/\/\
   (        )
  ==\  **  /==
   (        )
    \/\/\/\/
`,
  },
  Clocks: {
    glow: '|_',
    picture: String.raw`
    .-----.
   /   |   \
  |    |    |
  |    '--  |
  |         |
   \       /
    '-----'
`,
  },
};

export const ITEM_ART: Record<string, ItemPicture> = {
  ...WEAPON_ART,
  ...ARMOR_ART,
  ...TOOL_ART,
  'lag-spike': {
    glow: '/\\_',
    picture: String.raw`
        /\
       /  \
      /    \
  ___/      \  /\__
             \/
  [ 9999 ms ]
`,
  },
  'interrupt-switch': {
    glow: '!',
    picture: String.raw`
    .-------.
    |  /!\  |
    |  ===  |
    | |   | |
    | |ON | |
    | |___| |
    '-------'
`,
  },
  'task-scheduler': {
    glow: '#x',
    picture: String.raw`
   _|_____|_
  |=========|
  |x|x|x|#|#|
  |x|x|#|#| |
  |#|#| | | |
  |_|_|_|_|_|
`,
  },
  'real-time-kernel': {
    glow: '>*',
    picture: String.raw`
     .-*-*-.
   -/   |   \-
  -|  > | >> |-
  -|    '--* |-
  -|  >>>    |-
   -\       /-
     '-----'
`,
  },
  // Evolved items
  'plasma-edge': {
    tints: { hot: '*.~' },
    picture: String.raw`
      * . /|
     .   / |*
    *   /~/ .
   .   /~/ *
   \  /~/ .
  * \/~/
    /\\  *
   *  '
`,
  },
  'storm-array': {
    tints: { shock: '->z' },
    picture: String.raw`
  __   .--.  __
    \ (    ) |
  ---\-'--'--|->
  |   \ / /  ||
  ---- X /---|->
  |   / \    ||
  ---/---\---|->
  __/  z    _|
`,
  },
  'quake-driver': {
    tints: { power: '#' },
    picture: String.raw`
  .----------.
  |[##]||[##]|
  |[##]||[##]|
  '----||----'
   \   ||   /
  __\/\||/\/__
  __/\_||_/\__
`,
  },
  'singularity-rifle': {
    tints: { void: '@.\'' },
    picture: String.raw`
           .-=====-.
           '--| |--'              . .
 _______.-----+-+-----.________  ( @ )
|      | .. ( @ ) ..  |________)--' '
|   ___|______________|________)-( @ )
|  /  /  / |  | \_______/         ' '
|_/  /__/  |__|
`,
  },
  'glacier-engine': {
    tints: { cold: '*' },
    picture: String.raw`
      /\  /\
   __/* \/ *\__
  /  /\ [] /\  \
  \ /* \||/ *\ /
   \\__/||\__//
    \  *||*  /
     '--||--'
`,
  },
  'venom-loop': {
    tints: { poison: '~<>o' },
    picture: String.raw`
     .-----.
   .' .---. '.
  /  /  ,  \  \
  |  | (~~--< |
  \  \  '  /  /
   '. '---'  /
     '--<oo>'
        ' '
`,
  },
  'oracle-helm': {
    tints: { heal: 'O=' },
    picture: String.raw`
   \   |   /
    .-----.
   / .---. \
  | (  O  ) |
  |  '---'  |
  | |=====| |
   \_______/
`,
  },
  'hedgehog-array': {
    tints: { power: '+-' },
    picture: String.raw`
  \ | \|/ | /
  -.--. .--.-
  \|\ \_/ /|/
  --|--+--|--
  /|/  |  \|\
  --\__|__/--
  / | /|\ | \
`,
  },
  'titan-grip': {
    tints: { power: '#' },
    picture: String.raw`
   __ __ __
  |##|##|##|__
  |##|##|##|##|
  |[=======]##|
  |  TITAN    |
   \_________/
   |#########|
`,
  },
  'eclipse-boots': {
    tints: { void: '#' },
    picture: String.raw`
     .-"""-.
   .'  ###  '.
  /  #######  \
  |  #######  |
  \  ##### ___/
   '.  |      \
     '-|_______)
`,
  },
  'hive-drone': {
    tints: { shock: '@+=' },
    picture: String.raw`
     =+=  =+=
   __\o/__\o/__
  /  \__/\__/  \
  \__/ @\/@ \__/
  /  \__/\__/  \
  \__/  \/  \__/
   =+=      =+=
`,
  },
  'aegis-field': {
    tints: { block: '*\'.' },
    picture: String.raw`
    .-'''''-.
  .'  _____  '.
 /  .' .-. '.  \
 | |  ( * )  | |
 \  '._'-'_.'  /
  '.    |    .'
    '-..v..-'
`,
  },
};
