import { type Art, flickering } from '../art.ts';

/** The bosses and the mini-bosses that aren't an enhanced enemy. How to change one: see the README in src/art. */
export const BOSS_ART: Record<string, Art> = {
  // Starter Circuit
  mainboard: flickering(
    String.raw`
  _|_|_|_|_|_|_|_|_
 |  o--o   .---.   |
=|  |  |   |[=]|   |=
=|  o--o-- |[=]|   |=
=|   ____  '---'   |=
=|  |O  O|----o--o |=
=|  |_/\_|  ::::   |=
 |__________________|
   |##|      |##|
  /____\    /____\
`,
    'o=:',
    { shock: 'o=', cold: ':' },
  ),
  'surge-titan': flickering(
    String.raw`
     z  \  |  /  z
   z  .--'"""'--.  z
     /  (*) (*)  \
 z  |     vv      |  z
  \ |  =========  | /
   \|  =========  |/
  __|  =========  |__
 [__|_____________|__]
    /_z_/     \_z_\
`,
    'z*=',
    { shock: 'z*=' },
  ),
  compiler: flickering(
    String.raw`
    .---------------.
    | > make all    |
    |  (o)     (o)  |
    |    #######    |
    |  ERR 0x3F  _  |
    '-------.-------'
  <>=====[  :  ]=====<>
         [  :  ]
     .---'  :  '---.
    (_o_)  (_)  (_o_)
`,
    '#:o>',
    { heal: '>:', hot: '#', cold: 'o' },
  ),
  'furnace-core': flickering(
    String.raw`
     ( )   ( )   ( )
   .-' '---' '---' '-.
  /   ___________     \
 |   / *  *  *  *\     |
 |  | * (O) (O) * |    |
 |  |  *  *  *  * |    |
  \  \___________/    /
 __|=================|__
|##|   |##|   |##|   |##|
'--'   '--'   '--'   '--'
`,
    '*#=',
    { hot: '*O', power: '#' },
  ),
  'grid-tyrant': flickering(
    String.raw`
   z                 z
  _|_      /^\      _|_
 --+------/   \------+--
   |     / o o \     |
 --+----|   ^   |----+--
   |     \ === /     |
   |     /|\_/|\     |
   z    / |   | \    z
       /__|   |__\
`,
    'z+=o',
    { shock: 'z+', hot: 'o' },
  ),
  'relay-knight': flickering(
    String.raw`
      ___        ^
     /=o=\       |
    _\___/_      |
 .-/  z  \-.     |
 |#| zzz |\__\===+
 |#|  z  |       |
 '-\_____/       |
    |_|_|        |
   /_/ \_\
`,
    'zo=',
    { shock: 'zo=' },
  ),
  'battery-ogre': flickering(
    String.raw`
        _==_
     .-'----'-.
    |  o    o  |
    |   vvvv   |
  __|----------|__
 /  |[########]|  \
|_| |[#####   ]| |_|
 "  |[##      ]|  "
    '--.----.--'
     /_|    |_\
`,
    '#o',
    { heal: '#', hot: 'o' },
  ),
  // Coolant Circuit
  'glacier-engine': flickering(
    String.raw`
      *  /\   *   /\  *
    /\  /  \  /\ /  \
   /  \/ *  \/  \  * \
  |   (O)      (O)    |
  |  *    ____    *   |
 _|______/VVVV\_______|_
/(o)(o)(o)(o)(o)(o)(o)(o)\
\_________________________/
`,
    '*o',
    { cold: '*OV', block: 'o' },
  ),
  'chiller-prime': flickering(
    String.raw`
     .=================.
    /|  .---.   .---.  |\
   / | ( -+- ) ( -+- ) | \
  |  |  '---'   '---'  |  |
  |  |    \_______/    |  |
  |  |  ~ ~ ~ ~ ~ ~ ~  |  |
   \ | ~ ~ ~ ~ ~ ~ ~ ~ | /
    \|_________________|/
      ||  *   *   *  ||
`,
    '+~*',
    { cold: '~*+' },
  ),
  'pipe-hydra': flickering(
    String.raw`
  <oo\      /oo\     /oo>
   \_ \     \__/    / _/
     \ \     ||    / /
      \ \  __||__ / /
  ~    \ \/  ||  / /   ~
    ~   [====[]=====]  ~
  ~    /  ~  ||  ~  \
      |  ~   ||   ~  |
       \_____[]_____/
`,
    'o~=',
    { shock: 'o', cold: '~' },
  ),
  'pump-leviathan': flickering(
    String.raw`
        ___________
    _.-'  o     o  '-._
  .'  .-------------.  '.
 /   / v v v v v v v \   \
|   |  >>>  (  )  >>> |   |
 \   \ ^ ^ ^ ^ ^ ^ ^ /   /
  '._ '-------------' _.'
  /\ '-.___________.-' /\
 /__\   ||       ||   /__\
`,
    'o>',
    { hot: 'o', cold: '>' },
  ),
  permafrost: flickering(
    String.raw`
      .  *  _____  *  .
    *   .-'/\  /\'-.   *
  .   /  \/  \/  \/ \   .
  __ |   <O>   <O>   | __
 /  \|  /\  ___  /\  |/  \
|_**_|  \/ /***\ \/  |_**_|
      \    '---'    /
       |  *  |  *  |
      /____|   |____\
`,
    '*.',
    { cold: '*O.' },
  ),
  'frost-sentinel': flickering(
    String.raw`
       /\
    * /  \ *
     | <> |
   __|____|__
  /  \ ** /  \
 *|   |**|   |*
  |   |**|   |
   \  /  \  /
    \/ *  \/
`,
    '*',
    { cold: '*<>' },
  ),
  'slush-king': flickering(
    String.raw`
      \^/\^/\^/
      |_______|
    .'  o   o  '.
   /     ___     \
  |   ~ '---' ~   |
 /  ~    ~    ~    \
|  ~  ~     ~   ~   |
 '-.~___~__~___~_.-'
`,
    '~o^',
    { cold: '~o', shock: '^' },
  ),
  // Garden Circuit
  'worm-queen': flickering(
    String.raw`
        \^/\^/\^/
      .-'''''''''-.
     /  @     @    \
    |      vv       )__
     \  VVVVVVVV   /   '-.
   .-'(_)(_)(_)(_)'  o  o )
  (  o   o   o   o  __.--'
   '--(_)(_)(_)(_)-'   ~~<
`,
    '@o^~',
    { poison: '@o', shock: '^' },
  ),
  'botnet-mind': flickering(
    String.raw`
  [o]----.       .----[o]
     \   .-------.   /
 [o]--\./  .---.  \./--[o]
      |  ( @ @ )  |
      |  (  ~  )  |
 [o]--/'\  '---'  /'\--[o]
     /   '-------'   \
  [o]----'  |||  '----[o]
          __|||__
`,
    'o@~',
    { hot: 'o', poison: '@~' },
  ),
  'thorn-kernel': flickering(
    String.raw`
     \   |   |   |   /
   --.\__V___V___V__/.--
  >--|  #############  |--<
     |  ##(o)###(o)##  |
  >--|  ######^######  |--<
     |  ###vvvvvvv###  |
  >--|  #############  |--<
   --'/^^^^^^^^^^^^^\'--
     /   |   |   |   \
`,
    '#o',
    { heal: '#', hot: 'o' },
  ),
  'mold-server': flickering(
    String.raw`
    o  .-----------.  o
  .   @|[=====] o @|@  .
     @@|  @@       |@@
  o   @|[=====] o  |@
    .  |  (O) (O)  |   o
     @@|[=====] o @|@
   .  @|  @@@@@@   |@@ .
      @|__________@|
     (@@@@)    (@@@@@)
`,
    '@o.',
    { poison: '@o.', hot: 'O' },
  ),
  'ransom-bloom': flickering(
    String.raw`
      .-.  .-.  .-.
     (   \(   )/   )
   .-.\ .-------. /.-.
  (    | $ 0:59 $|    )
   '-'/|  X   X  |\'-'
     ( |  =====  | )
      '-'---.---'-'
        \   |   /
     .---\  |  /---.
          '.|.'
`,
    '$=:',
    { hot: '$X=', power: '0:59' },
  ),
  'spore-tank': flickering(
    String.raw`
           _________
  o  .    |  @ @ @  |
 .  ======|   (O)   |
  o       |__@_@_@__|
     .----'---------'----.
    /  oo   oo   oo   oo  \
   (o)=(o)=(o)=(o)=(o)=(o)
    \_____________________/
`,
    '@o.',
    { poison: '@.', power: 'O' },
  ),
  'hive-router': flickering(
    String.raw`
   |    |    |    |
   |    |    |    |
  .----------------.
 / __  __  __  __   \
| /oo\/oo\/oo\/oo\   |
| \__/\__/\__/\__/   |
|   \oo/\oo/\oo/  :: |
 '------------------'
  >o<    >o<    >o<
`,
    'o:',
    { shock: 'o', heal: ':' },
  ),
  // Dark Circuit
  'event-horizon': flickering(
    String.raw`
    .  ' . ---- . '  .
  '  . -  ______  - .  '
 .  /  .-'      '-.  \  .
   |  /   o    o   \  |
-=====|            |=====-
   |  \    ----    /  |
 '  \  '-.______.-'  /  '
  .  ' -  . . .  - '  .
    '  . ' ---- ' .  '
`,
    '.=o-',
    { void: ".'=-", hot: 'o' },
  ),
  'kernel-wraith': flickering(
    String.raw`
        .-"""""-.
       /  _   _  \
      |  (*) (*)  |
   /\ |     ^     | /\
  /  \ \  VVVVV  / /  \
 / /\ \ '.....' / /\ \
/_/  \_|:::::::|_/  \_\
       |:::::::|
       /::/ \::\
      '.'     '.'
`,
    '*:.',
    { void: ':.', hot: '*' },
  ),
  'infinite-loop': flickering(
    String.raw`
    .-====-.     .-====-.
  .' .----. '. .' .----. '.
 /  /      \  X  /      \  \
|  |   O    |/ \|    O   |  |
|  |        |\ /|        |  |
 \  \      /  X  \      /  /
  '. '----' .' '. '----' .'
    '-====-'     '-====-'
      while ( true ) { }
`,
    '=O',
    { shock: '=O', void: 'X' },
  ),
  'dark-fiber': flickering(
    String.raw`
     *   *   *   *   *
      \  |  / \  |  /
   *   \ | /   \ | /   *
    \___\|/_____\|/___/
    |  .---.   .---.  |
    |  |:O:|   |:O:|  |
    |  '---'   '---'  |
     \    ~~~~~~~    /
      '-._________.-'
         |||||||||
`,
    '*:~',
    { hot: '*~', void: ':' },
  ),
  'garbage-collector': flickering(
    String.raw`
         ___________
   _____|___________|_____
  |  _   ___________   _  |
  | |o| |///////////| |o| |
  | '-' |  ><   ><  | '-' |
  |     |_VVVVVVVVV_|     |
 _|_______________________|_
|##|  (@)  (@)  (@)  (@) |##|
 ""    "    "    "    "   ""
`,
    'o@#',
    { power: 'o#', void: '@', hot: '><' },
  ),
  'void-knight': flickering(
    String.raw`
       /\  ___  /\
      (  \/_ _\/  )
       \ | * * | /     /
     .--\|  ^  |/--.  /
    / :: '-...-' :: \/
   | |:::::::::::| |/
   |_|:::::::::::|_/
     |:::/   \:::|
    /___/     \___\
`,
    ':*',
    { void: ':', hot: '*' },
  ),
  'glitch-twin': flickering(
    String.raw`
    .----.     .:--:.
   | x  x |---: x  x :
   |  __  |---:  __  :
   | /  \ |---: /  \ :
    '-..-'     ':..:'
   /| ## |\   :: ## ::
  / | ## | \ :  :##:  :
    |_/\_|     :_/\_:
`,
    ':-#',
    { void: ':#', hot: 'x' },
  ),
};

const CROWN = '\\WWW/';

/** The picture of an enhanced enemy: the plain one with a crown and armor plates. */
export function plated({ frames, tints }: Art): Art {
  const plate = (frame: string) => {
    const lines = frame.split('\n').filter((line) => line.trim() !== '');
    const width = Math.max(...lines.map((line) => line.length));
    const indents = lines.map((line) => line.search(/\S/));
    const middle = Math.round((indents[0] + lines[0].length) / 2);
    const body = lines.map((line, row) =>
      row === 0 || row === lines.length - 1 ? `   ${line}` : `[] ${line.padEnd(width)} []`,
    );
    return [' '.repeat(Math.max(0, middle + 3 - 2)) + CROWN, ...body].join('\n');
  };
  return { frames: frames.map(plate), tints: { ...tints, power: `${tints?.power ?? ''}W[]` } };
}
