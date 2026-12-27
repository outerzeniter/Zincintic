// The picture of each class of items. Items without a picture of their own use it too.

import type { ItemPicture } from './index.ts';

export const CLASS_ART: Record<string, ItemPicture> = {
  Swords: {
    glow: ':',
    picture: String.raw`
           /\
          /:/
         /:/
        /:/
    \  /:/
     \/:/
     /\/
    /\ \
   (_)
`,
  },
  Spears: {
    glow: '*',
    picture: String.raw`
         /\
        <**>
         \/
        /
       /
      /
     /
`,
  },
  Bows: {
    glow: '->',
    picture: String.raw`
    __
      \  |
   ----\-|->
  |     ||
   ----/-|->
    __/  |
`,
  },
  Hammers: {
    glow: '#',
    picture: String.raw`
  .--------.
  |########|
  |########|
  '---||---'
      ||
      ||
      ||
`,
  },
  Daggers: {
    glow: ':',
    picture: String.raw`
      /\
     |::|
     |::|
     |::|
    '-||-'
      []
`,
  },
  Blasters: {
    glow: '*#=',
    picture: String.raw`
   ___________  *
  |___________)=
  |  |[#]|      *
  |  |---'
  |__|
`,
  },
  Flails: {
    glow: '#*',
    picture: String.raw`
        \|/
   o-o-(###)-
  o     /|\
  |
  |
  |
`,
  },
  Whips: {
    glow: '*',
    picture: String.raw`
     .---.
    /  *  \
   |  (_   |
    \   ) / *
   __'-' /
  |_____/ *
`,
  },
  Staffs: {
    glow: '*O',
    picture: String.raw`
  *  \ | /  *
    --(O)--
  *  / | \  *
       |
       |
       |
`,
  },
  Helmets: {
    glow: '=',
    picture: String.raw`
    .-----.
   /       \
  |  _____  |
  | |=====| |
  |  \___/  |
   \_______/
`,
  },
  Chestplates: {
    glow: '*',
    picture: String.raw`
  .--.   .--.
  |  \___/  |
  |\   |   /|
   |---*---|
   |   |   |
   \___|___/
`,
  },
  Gauntlets: {
    glow: '=',
    picture: String.raw`
    _ _ _
   | | | |_
   | | | | |
   |       |
   \_______/
   |=======|
`,
  },
  Boots: {
    glow: '=',
    picture: String.raw`
    ____
   |    |
   |====|
   |    |___
   |        \
   |_________)
`,
  },
  Drones: {
    glow: 'o+',
    picture: String.raw`
  ==+==   ==+==
     \_____/
    /  (o)  \
    \_______/
      |   |
`,
  },
  Shields: {
    glow: ':',
    picture: String.raw`
   _________
  |::::|::::|
  |::--+--::|
  |::::|::::|
   \:::|:::/
    '--v--'
`,
  },
  Scanners: {
    glow: ')o:',
    picture: String.raw`
   .-------.
   | ) ) ) |
   | ) ) o |
   |_______|
   | :: :: |
   '-------'
`,
  },
  Traps: {
    glow: '*=',
    picture: String.raw`
    /\/\/\/\
   (        )
  ==\  **  /==
   (        )
    \/\/\/\/
`,
  },
  Clocks: {
    glow: '|_',
    picture: String.raw`
    .-----.
   /   |   \
  |    |    |
  |    '--  |
  |         |
   \       /
    '-----'
`,
  },
};
