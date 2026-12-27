import type { ItemPicture } from './index.ts';

/** The pictures of single weapons. Any weapon without one uses the picture of its class. */
export const WEAPON_ART: Record<string, ItemPicture> = {
  // Swords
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
  'cryo-blaster': {
    tints: { cold: '*~' },
    picture: String.raw`
     .--.
   __|~~|______ *
  |  |~~|______)-*
  |  '--'[]|   *
  |  |-----'  *
  |__|
`,
  },
  'acid-sprayer': {
    tints: { poison: 'o.:' },
    picture: String.raw`
    ___
   |o:o|_____   . o
   |:o:|_____)< o .
   |___|  []|   . o
     |  ----'
     |__|
`,
  },
  'pulse-repeater': {
    tints: { shock: '=-' },
    picture: String.raw`
   ___________
  |==|==|==|==)- - -
  |==|==|==|==)- - -
  |  |[o]|~~~'
  |  |---'
  |__|
`,
  },
  'flare-gun': {
    tints: { hot: '*' },
    picture: String.raw`
              * *
   ______    * | *
  |      |==> -*-
  |  .---'   * | *
  |  |[]      * *
  |__|
`,
  },
  'packet-launcher': {
    tints: { power: '[]#' },
    picture: String.raw`
    _________
   /  ____   \
  |  |[##]| ===> [#]
   \_|____|__/
     |  |[]
     |  |
     |__|
`,
  },
  // Flails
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
