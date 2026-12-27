import type { ItemPicture } from '../index.ts';

export const WHIPS_ART: Record<string, ItemPicture> = {
  'thorn-whip': {
    tints: { poison: '^<>', heal: '&' },
    picture: String.raw`
     ^.--<--.
   & /  .-.  \>
  < |  ( & )  |
     \  '-'  /^
   ^  '--.--'
   __&__/ <
  |____/
`,
  },
  'live-cable': {
    tints: { shock: 'z*' },
    picture: String.raw`
    .-------.  z
   (  .---.  )*
    \(     )/ z
     '--.--'
   .----'
  _|_
 |= =|
`,
  },
  'data-lash': {
    glow: '01',
    picture: String.raw`
    .-0-1-1-.
   1         0
   0  .-1-.  1
    \ 0   /  0
  __ '---' .1
 |==|0-1-0-'
 '--'
`,
  },
  'cold-cable': {
    tints: { cold: '*' },
    picture: String.raw`
   *.-~-.*
   /     \   *
  |*     /*
   \   .'
    '.'  *
   *__\
   |__|
`,
  },
  'acid-lash': {
    tints: { poison: 'o.' },
    picture: String.raw`
     __   o
   .'  '.   .
  /  /\  \ o
  | |  \  '._o
  | |   '-.__>
  |_|  o   .
`,
  },
  'fiber-whip': {
    tints: { heal: '*' },
    picture: String.raw`
              *
     .---.   /*
    /     \_/ *
   |  .-.___.-*
    \ \      \*
   __\_\      *
  |____|
`,
  },
  'jumper-cable': {
    tints: { shock: 'z' },
    picture: String.raw`
  <(__.-.  .-.__)>
      |  \/  |
   z  |  /\  |  z
      '-'  '-'
       \    /
   z    )  (    z
       /____\
`,
  },
  'tail-recursion': {
    tints: { void: '@' },
    picture: String.raw`
   .-----------.
   | .-------. |
   | | .---. | |
   | | | @ | | |
   | | '-- ' | |
   | '-------' |
   |__
`,
  },
};
