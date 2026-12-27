import type { ItemPicture } from '../index.ts';

export const BOWS_ART: Record<string, ItemPicture> = {
  'volt-bow': {
    tints: { shock: 'z->' },
    picture: String.raw`
    .-.  z
   /   \.
  |     \ z
 --------|--->
  |     / z
   \   /'
    '-'  z
`,
  },
  'coil-crossbow': {
    glow: '@>',
    picture: String.raw`
      .---.
     /  |  \
  ==@@@@|====>
     \  |  /
      '-|-'
     ___|
    |__/
`,
  },
  'relay-bow': {
    glow: '>-*',
    picture: String.raw`
    __
      \  |  *
  ->---\-|->
  -->---||-->
  ->---/-|->
    __/  |  *
`,
  },
  'ember-recurve': {
    tints: { hot: '*~>' },
    picture: String.raw`
     __
    /  \ ~
   |    \
   |  ~  \ *
  -+------\-*>
   |  ~  / *
   |    /
    \__/ ~
`,
  },
  'frost-string': {
    tints: { cold: '*' },
    picture: String.raw`
    _*_
      \*\
    *  \ |
  --*---)|-->
    *  / |
     _/*/
    *
`,
  },
  'spore-bow': {
    tints: { poison: 'o@.' },
    picture: String.raw`
    .--.
     \  '. o
      \ @ \  .
  ----@@@@->o
      / @ /  .
     /  .' o
    '--'
`,
  },
  'latency-bow': {
    tints: { void: '.:' },
    picture: String.raw`
   \\
    \\ . . . .
     \\
  .:.:||-:-:->
     //
    // . . . .
   //
`,
  },
  'twin-limb': {
    tints: { power: '>' },
    picture: String.raw`
   __      __
     \    \
  ----)>---)>
     /    /
     \    \
  ----)>---)>
   __/  __/
`,
  },
};
