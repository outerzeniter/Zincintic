import type { ItemPicture } from '../index.ts';

export const DAGGERS_ART: Record<string, ItemPicture> = {
  'short-pin': {
    glow: ':',
    picture: String.raw`
       .
      /:\
      |:|
      |:|
    .-'-'-.
    |=====|
    '-----'
`,
  },
  'twin-shards': {
    glow: '/',
    picture: String.raw`
     /|    |\
    / |    | \
   / /|    |/ \
   |/ |    | /|
    \_|    |_/
    [ ]    [ ]
    [_]    [_]
`,
  },
  'solder-knife': {
    tints: { hot: '*:' },
    picture: String.raw`
      *  .
     /:| *
     |:|
     |:|  *
    [===]
     | |
     | |~~~
     '-'
`,
  },
  'cache-knife': {
    tints: { heal: '01' },
    picture: String.raw`
       /|
      /0|
     /1 |
     |0 |
     |1 |
    =====
     |L1|
     '--'
`,
  },
  'frost-pick': {
    tints: { cold: '*' },
    picture: String.raw`
    *
   \  *
    \\
   * \\   *
      \\_
      /  \
      \   \
       \__/
`,
  },
  'venom-pin': {
    tints: { poison: '~o' },
    picture: String.raw`
        |
        |
       .|.
       |~|
       |~|
       |~|
     __|_|__
      (_o_)
`,
  },
  'rust-nail': {
    tints: { rust: '#:' },
    picture: String.raw`
    _______
   |___:___|
      |#|
      |:|
      |#|
      |:|
      \#/
       V
`,
  },
  'phantom-edge': {
    tints: { void: '.:' },
    picture: String.raw`
      .    /\
     . .  |  |
     : :  |  |
     : :  |  |
    .:.:.-+--+-
     ' '   []
      '    ''
`,
  },
};
