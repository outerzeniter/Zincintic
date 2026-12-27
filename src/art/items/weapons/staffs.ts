import type { ItemPicture } from '../index.ts';

export const STAFFS_ART: Record<string, ItemPicture> = {
  'lantern-staff': {
    tints: { shock: '*' },
    picture: String.raw`
     .---.
    /  _  \
   |  /_\
   | |***|
   | |***|
   |  '-'
   |
   |
`,
  },
  'root-staff': {
    tints: { heal: '&' },
    picture: String.raw`
    & .-. &
     (   )
   &  \ /  &
       |&
      &|
       |
     ./|\.
    / / \ \
`,
  },
  'beacon-staff': {
    tints: { hot: '*', shock: ')(' },
    picture: String.raw`
   ( ( * ) )
    ( /_\ )
      |||
      /|\
       |
       |
       |
       |
`,
  },
  'frost-rod': {
    tints: { cold: '*' },
    picture: String.raw`
    *  .  *
     \ | /
  *--[ * ]--*
     / | \
    *  |  *
       |
       |
       |
`,
  },
  'spore-crook': {
    tints: { poison: 'o' },
    picture: String.raw`
     .---.
    /  o  \
   |  .-.  |
    o | o\_/
      |   o
      | o
      |
      |
`,
  },
  'ground-rod': {
    tints: { shock: 'z' },
    picture: String.raw`
       _
      |_|
    z  |  z
      z|z
       |
   ____|____
     __|__
       |
`,
  },
  'root-wand': {
    tints: { heal: '#>_' },
    picture: String.raw`
   .-------.
   | #>_   |
   |       |
   '---+---'
       |
       |
       |
       |
`,
  },
  'eclipse-staff': {
    tints: { void: '#' },
    picture: String.raw`
    \ .---. /
     / ####\
  --| ##### |--
     \ ####/
    / '---' \
        |
        |
        |
`,
  },
};
