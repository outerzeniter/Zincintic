import type { ItemPicture } from './index.ts';

/** The pictures of weapons that aren't evolved. */
export const WEAPON_ART: Record<string, ItemPicture> = {
  // Swords
  'arc-blade': {
    tints: { shock: 'z' },
    picture: String.raw`
           /|
     z    / |
         / /  z
     z  / /
    \  / /  z
     \/_/
     /\\
    (_)
`,
  },
  'fuse-saber': {
    tints: { hot: '*.', power: '~' },
    picture: String.raw`
         . *
        *.*
        /~/
       /~/
      /~/
    _/~/_
    '/ /'
    /_/
`,
  },
  splitwire: {
    glow: '~',
    picture: String.raw`
     |\   /|
     | \ / |
     |~| |~|
     |~| |~|
      \~v~/
     __|~|__
     '-| |-'
       |_|
`,
  },
  'rust-cutter': {
    tints: { rust: ':.' },
    picture: String.raw`
         _
        /:|
       /.:|
      /:./
     /.:/
  \_/:./
   \\_/
   /\\
  (_)
`,
  },
  'cold-edge': {
    tints: { cold: '*' },
    picture: String.raw`
    *    /|
        /*|  *
   *   / /
      /*/
   __/ /  *
  *\_\/
   / \\
  /_/  *
`,
  },
  'toggle-blade': {
    tints: { shock: '=|' },
    picture: String.raw`
      .-.
      |=|
      |=|
      |=|
      |=|
    __|=|__
   |ON |OFF|
    '--+--'
       |
`,
  },
  'turbo-katana': {
    tints: { power: '>' },
    picture: String.raw`
              _
  >>>       .'/
    >>>   .' /
  >>>   .' .'
     _.' .'
    /\ .'
   / //
  /_/
`,
  },
  'null-edge': {
    tints: { void: '.' },
    picture: String.raw`
          . .
         .  .
        .  .
       .  .
      .  .
   \_/_./
    \_/
    /\\
   (0)
`,
  },
  // Spears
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
  // Bows
  'volt-bow': {
    tints: { shock: 'z->' },
    picture: String.raw`
    .-.  z
   /   \.
  |     \ z
 --------|--->
  |     / z
   \   /'
    '-'  z
`,
  },
  'coil-crossbow': {
    glow: '@>',
    picture: String.raw`
      .---.
     /  |  \
  ==@@@@|====>
     \  |  /
      '-|-'
     ___|
    |__/
`,
  },
  'relay-bow': {
    glow: '>-*',
    picture: String.raw`
    __
      \  |  *
  ->---\-|->
  -->---||-->
  ->---/-|->
    __/  |  *
`,
  },
  'ember-recurve': {
    tints: { hot: '*~>' },
    picture: String.raw`
     __
    /  \ ~
   |    \
   |  ~  \ *
  -+------\-*>
   |  ~  / *
   |    /
    \__/ ~
`,
  },
  'frost-string': {
    tints: { cold: '*' },
    picture: String.raw`
    _*_
      \*\
    *  \ |
  --*---)|-->
    *  / |
     _/*/
    *
`,
  },
  'spore-bow': {
    tints: { poison: 'o@.' },
    picture: String.raw`
    .--.
     \  '. o
      \ @ \  .
  ----@@@@->o
      / @ /  .
     /  .' o
    '--'
`,
  },
  'latency-bow': {
    tints: { void: '.:' },
    picture: String.raw`
   \\
    \\ . . . .
     \\
  .:.:||-:-:->
     //
    // . . . .
   //
`,
  },
  'twin-limb': {
    tints: { power: '>' },
    picture: String.raw`
   __      __
     \    \
  ----)>---)>
     /    /
     \    \
  ----)>---)>
   __/  __/
`,
  },
  // Hammers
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
  // Daggers
  'short-pin': {
    glow: ':',
    picture: String.raw`
       .
      /:\
      |:|
      |:|
    .-'-'-.
    |=====|
    '-----'
`,
  },
  'twin-shards': {
    glow: '/',
    picture: String.raw`
     /|    |\
    / |    | \
   / /|    |/ \
   |/ |    | /|
    \_|    |_/
    [ ]    [ ]
    [_]    [_]
`,
  },
  'solder-knife': {
    tints: { hot: '*:' },
    picture: String.raw`
      *  .
     /:| *
     |:|
     |:|  *
    [===]
     | |
     | |~~~
     '-'
`,
  },
  'cache-knife': {
    tints: { heal: '01' },
    picture: String.raw`
       /|
      /0|
     /1 |
     |0 |
     |1 |
    =====
     |L1|
     '--'
`,
  },
  'frost-pick': {
    tints: { cold: '*' },
    picture: String.raw`
    *
   \  *
    \\
   * \\   *
      \\_
      /  \
      \   \
       \__/
`,
  },
  'venom-pin': {
    tints: { poison: '~o' },
    picture: String.raw`
        |
        |
       .|.
       |~|
       |~|
       |~|
     __|_|__
      (_o_)
`,
  },
  'rust-nail': {
    tints: { rust: '#:' },
    picture: String.raw`
    _______
   |___:___|
      |#|
      |:|
      |#|
      |:|
      \#/
       V
`,
  },
  'phantom-edge': {
    tints: { void: '.:' },
    picture: String.raw`
      .    /\
     . .  |  |
     : :  |  |
     : :  |  |
    .:.:.-+--+-
     ' '   []
      '    ''
`,
  },
  // Blasters
  'spark-pistol': {
    tints: { shock: '*z' },
    picture: String.raw`
   __________________
  /_|_|_|_|__________|===o  *
 |  [z z z] _________|===o z*
 |_   _____/  ''     *
  /  /(  )
 /  /  ''
/__/
`,
  },
  'rail-rifle': {
    glow: '->',
    picture: String.raw`
          .-=====-.
          '--| |--'
 ______.-----+-+----.______________________
|     | [] [] [] [] |======================|
|   __|_____________|-  -  -  -  -  -  -  -  ->
|  /   |  /\  |  |  |======================|
|_/    /_/  '-'  |__|
`,
  },
  'capacitor-cannon': {
    glow: '#+',
    picture: String.raw`
        _||__||__||_
 ______|##||##||##|_|__________
|      |##||##||##| |          \__
|   +  |##||##||##| |  +   +    __)
|  ____|__________|_|__________/
|_/  /  / |__|   \  \
    /__/          \__\
`,
  },
  'cryo-blaster': {
    tints: { cold: '*~' },
    picture: String.raw`
         .--------.
 _______/ ~ ~ ~ ~ \_____________    *
|      | ~ ~ ~ ~ ~ |____________)-  * *
|  ____|___________|____________)- * *
|_/  /  /|    |\  \  ''       *
    /  / '----' \__   /__/
`,
  },
  'acid-sprayer': {
    tints: { poison: 'o.:' },
    picture: String.raw`
       .-------.
       | o : o |      __
 ______|_:_o_:_|_____|  \   . o
|      [ ]  [ ] _____|  |) o . :
|  ____________/     |__/   : o
|_/  /  /  | |        ''   . o
    /__/   |_|
`,
  },
  'pulse-repeater': {
    tints: { shock: '=-' },
    picture: String.raw`
      ____________________
 ____/ |==|==|==|==|==|  _\________
|      |==|==|==|==|==| |__________)- - -
|   ___|==|==|==|==|==|_|__________)- - -
|__/  /  / |      |  /__\
     /__/  | [oo] |
           '------'
`,
  },
  'flare-gun': {
    tints: { hot: '*' },
    picture: String.raw`
    _________________       * *
   /_|      _________\__  *  |  *
  |  |     |  ____    __)  --*--
  |__ _____|_/      *  |  *
   /  /( )                  * *
  /  /  '
 /__/
`,
  },
  'packet-launcher': {
    tints: { power: '[]#' },
    picture: String.raw`
      __________________________
 ____/  ____   ____   ____      \
|      |[##]| |[##]| |[##]|  === |  [##]
|   ___|____|_|____|_|____|  === |  [##]
|__/ \__________________________/
      /  /    |  |
     /__/     |__|
`,
  },
  // Flails
  'frost-flail': {
    tints: { cold: '*#' },
    picture: String.raw`
       * | *
   o-o--(#)--
  o    * | *
  |  *   '   *
  |
 [ ]
 [_]
`,
  },
  'magnet-flail': {
    tints: { hot: 'N', cold: 'S' },
    picture: String.raw`
      .------.
   o-o|NN  SS|
  o   |N|--|S|
  |   |N|  |S|
  |   '-'  '-'
 [ ]
 [_]
`,
  },
  'buzz-flail': {
    glow: '~)',
    picture: String.raw`
      ~  \|/  ~
   o-o--(o_o) )
  o   ~  /|\ ) )
  |    ~  ~  )
  |
 [ ]
 [_]
`,
  },
  'toxic-censer': {
    tints: { poison: '~@' },
    picture: String.raw`
  |   ~  ~
  |  ~  ~  ~
  o-o-.___.
      |@ @|
     /| @ |\
     \|@_@|/
       \_/
`,
  },
  'ember-chain': {
    tints: { hot: '*o' },
    picture: String.raw`
     *o*o*
   *o     o*
  *o       o*
   |     .-*-.
   |    ( *** )
   |     '-*-'
   |
`,
  },
  'wrecking-ball': {
    tints: { power: '#' },
    picture: String.raw`
  \
   \
    o
     o
      .###.
     #######
     #######
      '###'
`,
  },
  'storm-ball': {
    tints: { shock: 'z*' },
    picture: String.raw`
  |      z   z
  o     .---. z
   o-o-(  *  )
    z  ( *** )
       (  *  ) z
      z '---'
`,
  },
  'echo-chain': {
    tints: { void: '()' },
    picture: String.raw`
  |
  o-o-o
      |  ( (
    .-+-.  ( (
   ( ### ) ) )
    '---'  ) )
         ( (
`,
  },
  // Whips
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
  // Staffs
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
