// The pictures of evolved items, which are made by merging two others.

import type { ItemPicture } from './index.ts';

export const EVOLVED_ART: Record<string, ItemPicture> = {
  'lag-spike': {
    glow: '/\\_',
    picture: String.raw`
        /\
       /  \
      /    \
  ___/      \  /\__
             \/
  [ 9999 ms ]
`,
  },
  'interrupt-switch': {
    glow: '!',
    picture: String.raw`
    .-------.
    |  /!\  |
    |  ===  |
    | |   | |
    | |ON | |
    | |___| |
    '-------'
`,
  },
  'task-scheduler': {
    glow: '#x',
    picture: String.raw`
   _|_____|_
  |=========|
  |x|x|x|#|#|
  |x|x|#|#| |
  |#|#| | | |
  |_|_|_|_|_|
`,
  },
  'real-time-kernel': {
    glow: '>*',
    picture: String.raw`
     .-*-*-.
   -/   |   \-
  -|  > | >> |-
  -|    '--* |-
  -|  >>>    |-
   -\       /-
     '-----'
`,
  },
  // Evolved items
  'plasma-edge': {
    tints: { hot: '*.~' },
    picture: String.raw`
      * . /|
     .   / |*
    *   /~/ .
   .   /~/ *
   \  /~/ .
  * \/~/
    /\\  *
   *  '
`,
  },
  'storm-array': {
    tints: { shock: '->z' },
    picture: String.raw`
  __   .--.  __
    \ (    ) |
  ---\-'--'--|->
  |   \ / /  ||
  ---- X /---|->
  |   / \    ||
  ---/---\---|->
  __/  z    _|
`,
  },
  'quake-driver': {
    tints: { power: '#' },
    picture: String.raw`
  .----------.
  |[##]||[##]|
  |[##]||[##]|
  '----||----'
   \   ||   /
  __\/\||/\/__
  __/\_||_/\__
`,
  },
  'singularity-rifle': {
    tints: { void: '@.\'' },
    picture: String.raw`
           .-=====-.
           '--| |--'              . .
 _______.-----+-+-----.________  ( @ )
|      | .. ( @ ) ..  |________)--' '
|   ___|______________|________)-( @ )
|  /  /  / |  | \_______/         ' '
|_/  /__/  |__|
`,
  },
  'glacier-engine': {
    tints: { cold: '*' },
    picture: String.raw`
      /\  /\
   __/* \/ *\__
  /  /\ [] /\  \
  \ /* \||/ *\ /
   \\__/||\__//
    \  *||*  /
     '--||--'
`,
  },
  'venom-loop': {
    tints: { poison: '~<>o' },
    picture: String.raw`
     .-----.
   .' .---. '.
  /  /  ,  \  \
  |  | (~~--< |
  \  \  '  /  /
   '. '---'  /
     '--<oo>'
        ' '
`,
  },
  'oracle-helm': {
    tints: { heal: 'O=' },
    picture: String.raw`
   \   |   /
    .-----.
   / .---. \
  | (  O  ) |
  |  '---'  |
  | |=====| |
   \_______/
`,
  },
  'hedgehog-array': {
    tints: { power: '+-' },
    picture: String.raw`
  \ | \|/ | /
  -.--. .--.-
  \|\ \_/ /|/
  --|--+--|--
  /|/  |  \|\
  --\__|__/--
  / | /|\ | \
`,
  },
  'titan-grip': {
    tints: { power: '#' },
    picture: String.raw`
   __ __ __
  |##|##|##|__
  |##|##|##|##|
  |[=======]##|
  |  TITAN    |
   \_________/
   |#########|
`,
  },
  'eclipse-boots': {
    tints: { void: '#' },
    picture: String.raw`
     .-"""-.
   .'  ###  '.
  /  #######  \
  |  #######  |
  \  ##### ___/
   '.  |      \
     '-|_______)
`,
  },
  'hive-drone': {
    tints: { shock: '@+=' },
    picture: String.raw`
     =+=  =+=
   __\o/__\o/__
  /  \__/\__/  \
  \__/ @\/@ \__/
  /  \__/\__/  \
  \__/  \/  \__/
   =+=      =+=
`,
  },
  'aegis-field': {
    tints: { block: '*\'.' },
    picture: String.raw`
    .-'''''-.
  .'  _____  '.
 /  .' .-. '.  \
 | |  ( * )  | |
 \  '._'-'_.'  /
  '.    |    .'
    '-..v..-'
`,
  },
};
