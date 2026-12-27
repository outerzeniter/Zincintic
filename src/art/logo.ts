// The Zincintic logo, shown while the game starts, in the installer and in the box on the computer.

import { type Art, flickering } from './art.ts';

/** The letters. Each # turns into a 0 or a 1, and every other character stays empty. */
export const WORDMARK = String.raw`
####### #### ##   ##  ###### #### ##   ## ###### ####  ######
    ##   ##  ###  ## ##       ##  ###  ##   ##    ##  ##
  ##     ##  ## # ## ##       ##  ## # ##   ##    ##  ##
 ##      ##  ##  ### ##       ##  ##  ###   ##    ##  ##
####### #### ##   ##  ###### #### ##   ##   ##   ####  ######
`;

/** The door at the end of a corridor. */
export const DOOR: Art = flickering(
  String.raw`
     ____________________
    /                    \
   /    ______________    \
  /    /              \    \
 /    /    ________    \    \
|    |    /        \    |    |
|    |   /   ____   \   |    |
|    |  |   /::::\   |  |    |
|    |  |  |::::::|  |  |    |
|    |  |  |::::::|  |  |    |
|    |  |  |::::::|  |  |    |
|    |  |__|::::::|__|  |    |
|    |  /            \  |    |
|    |_/______________\_|    |
|   /                    \   |
|__/______________________\__|
`,
  ':',
  { shock: ':.' },
);
