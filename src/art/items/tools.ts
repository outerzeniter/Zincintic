import type { ItemPicture } from './index.ts';

/** The pictures of tools that aren't evolved. */
export const TOOL_ART: Record<string, ItemPicture> = {
  // Drones
  'scout-drone': {
    glow: 'o.',
    picture: String.raw`
  --+--   --+--
     \_____/
    /  (o)  \
    \___.___/
       . .
      .   .
     .     .
`,
  },
  'repair-drone': {
    tints: { heal: '+' },
    picture: String.raw`
  --o--   --o--
     \_____/
    /  _+_  \
   |  +++++  |
    \___+___/
     //   \\
    (/     \)
`,
  },
  'decoy-drone': {
    glow: '~',
    picture: String.raw`
      --+--
    .---|---.
   |  O   O  |
   |   ---   |
    '--. .--'
   ~  /| |\  ~
     ~ ~ ~ ~
`,
  },
  'ice-drone': {
    tints: { cold: '*V' },
    picture: String.raw`
  ==+==   ==+==
     \_____/
    /* (O) *\
    \___*___/
     V V V V
    *   V   *
      *   *
`,
  },
  'spark-drone': {
    tints: { shock: 'zo' },
    picture: String.raw`
     \\   //
   z  \\_//  z
     .(o o).
    /=|===|=\
     '.===.'
   z    V    z
`,
  },

  // Shields
  'pulse-shield': {
    glow: '/\\_',
    picture: String.raw`
   .---------.
   |         |
   |   /\    |
   |__/  \  _|
   |      \/ |
    \       /
     '--v--'
`,
  },
  'wall-panel': {
    glow: 'o',
    picture: String.raw`
  .-----------.
  |o___|____o_|
  |__|____|___|
  |____|____|_|
  |__|____|___|
  |o___|____o_|
  '-----------'
`,
  },
  'bubble-field': {
    tints: { block: 'oO.' },
    picture: String.raw`
     .-"""-.
   .'  o    '.
  /  O    .   \
  |      o  O |
  \  .  O     /
   '.     o .'
     '-...-'
`,
  },
  'coolant-tank': {
    tints: { cold: '~*' },
    picture: String.raw`
     __[=]__
    /       \
    |~~*~~~~|
    |~~~~~*~|=o
    |*~~~~~~| |
    |~~~*~~~| |
    \_______/
`,
  },
  'mirror-shield': {
    glow: '/',
    picture: String.raw`
   ___________
  |  //    // |
  | //    //  |
  |//    //  /|
   \    //  //
    \  //  //
     '--v--'
`,
  },

  // Scanners
  'wall-scanner': {
    glow: '.x',
    picture: String.raw`
   .----.  |  |
   |[##]|..|x |
   |    |..|  |
   | () |..| x|
   |    |..|  |
   '----'  |  |
`,
  },
  'loot-finder': {
    tints: { shock: '$*' },
    picture: String.raw`
  .--.
  |::|\
  '--' \
        \
    * .--\--.
   $ (  ---  )
  *$$ '-----'
`,
  },
  'key-reader': {
    glow: '#',
    picture: String.raw`
   .---------.
   | # # # # |
   | ## # ## |
   |---------|
   |   (o)   |
   |   /_\   |
   '---------'
`,
  },
  'echo-scanner': {
    glow: ')(',
    picture: String.raw`
      .---.
  ( ( | O | ) )
   (( |---| ))
  ( ( | O | ) )
      |---|
      |:::|
      '---'
`,
  },
  'heat-scanner': {
    tints: { hot: '#', power: '+', shock: '.' },
    picture: String.raw`
   .---------.
   |...+++...|
   |..+###+..|
   |..+###+..|
   |...+++...|
   '---. .---'
       |_|
`,
  },

  // Traps
  'snare-mine': {
    tints: { hot: '*' },
    picture: String.raw`
      \ | /
     .-'''-.
  --/   *   \--
   |  *****  |
  --\   *   /--
     '-...-'
      / | \
`,
  },
  'shock-tile': {
    tints: { shock: 'z' },
    picture: String.raw`
    ___________
   /   /z /   /
  /___/__/z__/
  z  / z/   / z
  __/__/___/
   /  z/   /
  '--------'
`,
  },
  'foam-canister': {
    glow: 'oO',
    picture: String.raw`
     _[]=  o
    |    |oO
    |FOAM| Oo
    |    |oOo
    |    |OoOo
    |____|oOoO
    '----'
`,
  },
  'seed-trap': {
    tints: { poison: '@', heal: '&' },
    picture: String.raw`
     & . &
      \|/ &
   &   |  /
  /\/\/|\/\/\
  \   @@@   /
   \  @@@  /
    '-----'
`,
  },
  'ice-trap': {
    tints: { cold: '*^' },
    picture: String.raw`
     ^   ^
    /*\ /*\  ^
   /* */ * \/*\
  /  *  *  * * \
  '-------------'
   \  *    *  /
    '--------'
`,
  },
  tripwire: {
    glow: '-!',
    picture: String.raw`
   _         _
  |o|-------|o|
  | |       | |
  | |-------| |
  | |  (!)  | |
  |_|-------|_|
  /_\       /_\
`,
  },
};
