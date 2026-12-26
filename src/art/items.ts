// The pictures on cards and item pages. To give an item its own picture, add it to ITEM_ART under
// the item's id. Until then the picture of its class is used. Edited like src/art/enemies.ts.
// About 15 characters wide and 7 lines tall looks best.

export const CLASS_ART: Record<string, string> = {
  Swords: String.raw`
           /\
          / /
         / /
        / /
    \  / /
     \/ /
     /\/
    /\ \
   (_)
`,
  Spears: String.raw`
         /\
         \/
        /
       /
      /
     /
    /
`,
  Bows: String.raw`
    __
      \  |
   ----\-|->
  |     ||
   ----/-|->
    __/  |
`,
  Hammers: String.raw`
  .--------.
  |########|
  |########|
  '---||---'
      ||
      ||
      ||
`,
  Daggers: String.raw`
      /\
      ||
      ||
     _||_
    '-||-'
      []
`,
  Blasters: String.raw`
   ___________
  |___________)=
  |  |[ ]|
  |  |---'
  |__|
`,
  Flails: String.raw`
        \|/
   o-o-(###)-
  o     /|\
  |
  |
  |
`,
  Whips: String.raw`
     .---.
    /  .  \
   |  (_   |
    \   ) /
   __'-' /
  |_____/
`,
  Staffs: String.raw`
    \ | /
   --(O)--
    / | \
      |
      |
      |
`,
  Helmets: String.raw`
    .-----.
   /       \
  |  _____  |
  | |=====| |
  |  \___/  |
   \_______/
`,
  Chestplates: String.raw`
  .--.   .--.
  |  \___/  |
  |\   |   /|
   |---+---|
   |   |   |
   \___|___/
`,
  Gauntlets: String.raw`
    _ _ _
   | | | |_
   | | | | |
   |       |
   \_______/
   |=======|
`,
  Boots: String.raw`
    ____
   |    |
   |====|
   |    |___
   |        \
   |_________)
`,
  Drones: String.raw`
  ==+==   ==+==
     \_____/
    /  (o)  \
    \_______/
      |   |
`,
  Shields: String.raw`
   _________
  |    |    |
  |  --+--  |
  |    |    |
   \   |   /
    '--v--'
`,
  Scanners: String.raw`
   .-------.
   | ) ) ) |
   | ) ) o |
   |_______|
   | :: :: |
   '-------'
`,
  Traps: String.raw`
    /\/\/\/\
   (        )
  ==\  ()  /==
   (        )
    \/\/\/\/
`,
};

export const ITEM_ART: Record<string, string> = {
  // Evolved items
  'plasma-edge': String.raw`
      * . /|
     .   / |*
    *   /~/ .
   .   /~/ *
   \  /~/ .
  * \/~/
    /\\  *
   *  '
`,
  'storm-array': String.raw`
  __   .--.  __
    \ (    ) |
  ---\-'--'--|->
  |   \ / /  ||
  ---- X /---|->
  |   / \    ||
  ---/---\---|->
  __/  z    _|
`,
  'quake-driver': String.raw`
  .----------.
  |[##]||[##]|
  |[##]||[##]|
  '----||----'
   \   ||   /
  __\/\||/\/__
  __/\_||_/\__
`,
  'singularity-rifle': String.raw`
              . .
   _________ ( @ )
  |____===__)-' '
  |  |[ ]|---.
  |  |---' ( @ )
  |__|      ' '
`,
  'glacier-engine': String.raw`
      /\  /\
   __/* \/ *\__
  /  /\ [] /\  \
  \ /* \||/ *\ /
   \\__/||\__//
    \  *||*  /
     '--||--'
`,
  'venom-loop': String.raw`
     .-----.
   .' .---. '.
  /  /  ,  \  \
  |  | (~~--< |
  \  \  '  /  /
   '. '---'  /
     '--<oo>'
        ' '
`,
  'oracle-helm': String.raw`
   \   |   /
    .-----.
   / .---. \
  | (  O  ) |
  |  '---'  |
  | |=====| |
   \_______/
`,
  'hedgehog-array': String.raw`
  \ | \|/ | /
  -.--. .--.-
  \|\ \_/ /|/
  --|--+--|--
  /|/  |  \|\
  --\__|__/--
  / | /|\ | \
`,
  'titan-grip': String.raw`
   __ __ __
  |##|##|##|__
  |##|##|##|##|
  |[=======]##|
  |  TITAN    |
   \_________/
   |#########|
`,
  'eclipse-boots': String.raw`
     .-"""-.
   .'  ###  '.
  /  #######  \
  |  #######  |
  \  ##### ___/
   '.  |      \
     '-|_______)
`,
  'hive-drone': String.raw`
     =+=  =+=
   __\o/__\o/__
  /  \__/\__/  \
  \__/ @\/@ \__/
  /  \__/\__/  \
  \__/  \/  \__/
   =+=      =+=
`,
  'aegis-field': String.raw`
    .-'''''-.
  .'  _____  '.
 /  .' .-. '.  \
 | |  ( * )  | |
 \  '._'-'_.'  /
  '.    |    .'
    '-..v..-'
`,
};
