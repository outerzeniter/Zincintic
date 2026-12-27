import type { ItemPicture } from '../index.ts';

export const SWORDS_ART: Record<string, ItemPicture> = {
  'arc-blade': {
    tints: { shock: 'z' },
    picture: String.raw`
           /|
     z    / |
         / /  z
     z  / /
    \  / /  z
     \/_/
     /\\
    (_)
`,
  },
  'fuse-saber': {
    tints: { hot: '*.', power: '~' },
    picture: String.raw`
         . *
        *.*
        /~/
       /~/
      /~/
    _/~/_
    '/ /'
    /_/
`,
  },
  splitwire: {
    glow: '~',
    picture: String.raw`
     |\   /|
     | \ / |
     |~| |~|
     |~| |~|
      \~v~/
     __|~|__
     '-| |-'
       |_|
`,
  },
  'rust-cutter': {
    tints: { rust: ':.' },
    picture: String.raw`
         _
        /:|
       /.:|
      /:./
     /.:/
  \_/:./
   \\_/
   /\\
  (_)
`,
  },
  'cold-edge': {
    tints: { cold: '*' },
    picture: String.raw`
    *    /|
        /*|  *
   *   / /
      /*/
   __/ /  *
  *\_\/
   / \\
  /_/  *
`,
  },
  'toggle-blade': {
    tints: { shock: '=|' },
    picture: String.raw`
      .-.
      |=|
      |=|
      |=|
      |=|
    __|=|__
   |ON |OFF|
    '--+--'
       |
`,
  },
  'turbo-katana': {
    tints: { power: '>' },
    picture: String.raw`
              _
  >>>       .'/
    >>>   .' /
  >>>   .' .'
     _.' .'
    /\ .'
   / //
  /_/
`,
  },
  'null-edge': {
    tints: { void: '.' },
    picture: String.raw`
          . .
         .  .
        .  .
       .  .
      .  .
   \_/_./
    \_/
    /\\
   (0)
`,
  },
};
