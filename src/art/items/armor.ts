import type { ItemPicture } from './index.ts';

/** The pictures of armor that isn't evolved. */
export const ARMOR_ART: Record<string, ItemPicture> = {
  // Helmets
  'visor-helm': {
    glow: '=>',
    picture: String.raw`
     _______
   .'       '.
  /  _______  \
  | |=======|>|
  | '-------' |
   \  .---.  /
    '-'   '-'
`,
  },
  'antenna-helm': {
    glow: ').(',
    picture: String.raw`
  ( ( . ) )
      |
    __|__   \ .
   /     \  |/
  |  ___  |_|
  | |___| |
   \_____/
`,
  },
  'scout-hood': {
    glow: '.',
    picture: String.raw`
       /\
     .'  '.
    /  __  \
   /  /  \  \
  |  | .. |  |
  |   \__/   |
   \_/    \_/
`,
  },
  'mirror-visor': {
    glow: '/',
    picture: String.raw`
     _______
   .'       '.
  | .-------. |
  | |// / //| |
  | | / // /| |
   \'-------'/
    '-.___.-'
`,
  },
  'static-crown': {
    glow: 'z*',
    picture: String.raw`
   z   *   z
  /\  /z\  /\
  | \/   \/ |
  |  *   *  |
  |=========|
   |       |
   '-------'
`,
  },

  // Chestplates
  'plated-vest': {
    glow: 'o',
    picture: String.raw`
  .--.   .--.
  |  \___/  |
  |o--o|o--o|
  ||__|||__||
  |o--o|o--o|
   |__|||__|
   '---^---'
`,
  },
  'coil-harness': {
    glow: '@',
    picture: String.raw`
  \\       //
   \\ .-. //
   @@@| |@@@
    \\'-'//
   @@@@@@@@@
    // | \\
   //  |  \\
`,
  },
  'fiber-cloak': {
    glow: ':',
    picture: String.raw`
      .---.
    .'  o  '.
   / : /|\ : \
  / : / | \ : \
  |: /: | :\ :|
  | : : | : : |
  '-'-'-'-'-'-'
`,
  },
  'bark-plate': {
    tints: { heal: '&' },
    picture: String.raw`
  &.--.   .--.
   |) \___/ (|
   |( )) ( ))| &
   |)) ( )) (|
   | ( )) ( )|
  & \)) ( )/
     '-.-.-'
`,
  },
  'thorn-mail': {
    glow: '<>^',
    picture: String.raw`
  ^.--. ^ .--.^
  <|  \___/  |>
  <|x x x x x|>
   |>x x x x<|
  <|x x x x x|>
   \ x x x x /
    '-v-v-v-'
`,
  },
  'battery-vest': {
    glow: '#+',
    picture: String.raw`
  .--.   .--.
  |  \___/  |
  | [+] [+] |
  | |#| |#| |
  | |#| |#| |
  | |_| |_| |
   \___|___/
`,
  },

  // Gauntlets
  'grip-glove': {
    glow: ':',
    picture: String.raw`
    _ _ _ _
   |:|:|:|:|
   |:|:|:|:|_
   | ::::: | |
   | ::::: / /
   |______/_/
   |______|
`,
  },
  'knuckle-guard': {
    glow: '#',
    picture: String.raw`
   .-..-..-..-.
   |#||#||#||#|
  .'--''--''-'|
  |  _______  |
  | (_______) |
  '-----------'
`,
  },
  'wrist-coil': {
    glow: '~*',
    picture: String.raw`
     _ _ _
    | | | |_
    |     | |
    |_____|/ *
   (~~~~~~~)
   (~~~~~~~) *
   (~~~~~~~)
`,
  },
  'spike-cuffs': {
    glow: '<>^',
    picture: String.raw`
      _ _ _
   ^ | | | |_
   | |     | |
  <==|_____|/=>
  <==|     |==>
  <==|_____|==>
`,
  },
  'relay-glove': {
    glow: '*-',
    picture: String.raw`
   _ _      _ _
  | | |    | | |
  |   |*--*|   |
  | o |    | o |
  |   |*--*|   |
  |___|    |___|
`,
  },

  // Boots
  'ground-boots': {
    glow: '=',
    picture: String.raw`
    ______
   |      |
   |  /|  |
   |  '/  |___
   |          \
  [============]
  [____________]
`,
  },
  'spring-boots': {
    glow: '/\\',
    picture: String.raw`
    ____
   |    |
   |    |___
   |________)
    \  /  \
    /  \  /
   ==========
`,
  },
  'quiet-boots': {
    glow: '.',
    picture: String.raw`
     ____
    |~~~~|
    |    |
    |  . '--.
    |  .  .  )
    '-------'
   . . . . . .
`,
  },
  'shadow-boots': {
    glow: '#',
    picture: String.raw`
     ____
    |    |  ##
    |    | ###
    |    '--.##
    |_______)##
   ##########
  ########
`,
  },
  'magnet-boots': {
    tints: { hot: 'NS', shock: '|' },
    picture: String.raw`
    ____
   |    |
   |    |____
   |_________)
   [N]     [S]
    | | | | |
  =============
`,
  },
  'skid-boots': {
    glow: '-',
    picture: String.raw`
        ____
  ---  |    |
    -- |    |___
  ---- |________)
   --- (o)  (o)
  _____________
`,
  },
};
