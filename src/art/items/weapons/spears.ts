import type { ItemPicture } from '../index.ts';

export const SPEARS_ART: Record<string, ItemPicture> = {
  'live-wire': {
    tints: { shock: 'z*' },
    picture: String.raw`
         z * z
          \|/
        z /~  *
         /
      __/
     /##/
    /##/
`,
  },
  'long-probe': {
    glow: '.',
    picture: String.raw`
             .
            /
           /
          /
        _/_
       /  /
      /::/
     /__/~~~o
`,
  },
  'trident-node': {
    glow: 'o',
    picture: String.raw`
    o   o   o
    |   |   |
    |   |   |
    '---o---'
        |
        |
        |
        |
`,
  },
  'acid-lance': {
    tints: { poison: 'o.' },
    picture: String.raw`
        /\
       /oo\
       \oo/
        ||  o
       _||_
      |o  o|  .
      |____|
        ||
        ||
`,
  },
  'icicle-pike': {
    tints: { cold: '*' },
    picture: String.raw`
         .
        /|
       /*|
      /*/
     /*/
    /_/
   //   *
  //  *
 //
`,
  },
  'lightning-rod': {
    tints: { shock: 'zZ/' },
    picture: String.raw`
    z     z
     \ o /
   z  \|/  z
       |
     --+--
       |
     --+--
       |
     __|__
`,
  },
  'bus-lance': {
    tints: { heal: '=' },
    picture: String.raw`
              __
   _______.--'  \
  |=|=|=|=|   >  >
  |=|=|=|=|___.-'
   |||||||
   |||||||
`,
  },
  'core-sampler': {
    tints: { void: '#' },
    picture: String.raw`
      ____
     /\/\/\
     \/\/\/
      |##|
      |##|
      |  |
     _|__|_
    |______|
       ||
`,
  },
};
