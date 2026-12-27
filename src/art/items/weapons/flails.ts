import type { ItemPicture } from '../index.ts';

export const FLAILS_ART: Record<string, ItemPicture> = {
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
};
