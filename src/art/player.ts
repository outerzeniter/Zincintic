// You, seen from behind. Edited like src/art/enemies.ts.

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
