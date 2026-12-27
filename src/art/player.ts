// You, seen from behind. How to edit it: README.md in this folder.

import type { Art } from './art.ts';

export const PLAYER_ART: Art = {
  tints: { shock: '*', cold: '=' },
  frames: [
    String.raw`
     ___
    /   \
    \___/   *
   _/===\_ /
  / |===| X
 |  |===|/
 '  |___|
    |   |
   _|   |_
`,
    String.raw`
     ___
    /   \   *
    \___/   |
   _/===\_ /
  / |=-=| X
  | |===|/
  ' |___|
    |   |
   _|   |_
`,
    String.raw`
     ___    *
    /   \   |
    \___/  /
   _/=-=\_/
  / |===| X
 |  |=-=|
 '  |___|
    |   |
   _|   |_
`,
  ],
};
