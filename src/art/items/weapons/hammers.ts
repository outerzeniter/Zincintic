import type { ItemPicture } from '../index.ts';

export const HAMMERS_ART: Record<string, ItemPicture> = {
  'ground-hammer': {
    glow: '=-',
    picture: String.raw`
  .---------.
  |  GROUND |]
  '---. .---'
      | |
      | |
   ===| |===
     --|--
       -
`,
  },
  'piston-maul': {
    glow: '#',
    picture: String.raw`
  .--.    .--.
  |  |####|  |
  |  |####|  |
  '--'-||-'--'
       ||
      _||_
      |  |
      |__|
`,
  },
  breaker: {
    glow: '!',
    picture: String.raw`
  .----.----.
  | ON |OFF |
  |____|_!!_|
  '---.||.--'
      ||
      ||
     (||)
`,
  },
  'cryo-sledge': {
    tints: { cold: '*' },
    picture: String.raw`
  *.-------.*
   |* * * *|
   | * * * |
   |*_*_*_*|
  *'--| |--'*
      | |
      | |
      |_|
`,
  },
  'thermite-mallet': {
    tints: { hot: '#*' },
    picture: String.raw`
     *  * *
   .-------.
  /#########\
  |#########|
   '--| |--'
    * | | *
      | |
      |_|
`,
  },
  gavel: {
    tints: { void: '=' },
    picture: String.raw`
     ____
    /=/ /\
   /=/ /  \
   \ \/   /
    \/\  /\
       \/  \
   _____ \  \
  |_____| \_/
`,
  },
  'rivet-hammer': {
    tints: { block: 'o' },
    picture: String.raw`
  .---------.
  | o  o  o |
  |_________|
  | o  o  o |
  '---| |---'
      |o|
      |o|
      |_|
`,
  },
  'rust-anchor': {
    tints: { rust: '#' },
    picture: String.raw`
       _
      (_)
    ---|---
       #
       #
  /\   #   /\
  \ \__#__/ /
   '--###--'
`,
  },
};
