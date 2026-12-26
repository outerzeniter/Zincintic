// Every enemy is plain data. Its picture is in src/art/enemies.ts under the same id.

export type Move = { name: string; damage?: number; block?: number; heal?: number };

export type Enemy = {
  id: string;
  name: string;
  health: number;
  /** Moves are used in order, then repeat, and the next one is always shown to the player. */
  moves: Move[];
  /** Parts dropped when the fight is won. */
  parts: number;
};

const LIST: Enemy[] = [
  // Starter Circuit
  {
    id: 'sentry',
    name: 'Sentry',
    health: 46,
    moves: [
      { name: 'Shock', damage: 8 },
      { name: 'Shield up', damage: 5, block: 5 },
      { name: 'Overload', damage: 17 },
    ],
    parts: 8,
  },
  { id: 'spark-bug', name: 'Spark Bug', health: 16, moves: [{ name: 'Zap', damage: 4 }], parts: 2 },
  {
    id: 'wire-rat',
    name: 'Wire Rat',
    health: 24,
    moves: [
      { name: 'Gnaw', damage: 5 },
      { name: 'Scurry', block: 6 },
      { name: 'Bite', damage: 9 },
    ],
    parts: 5,
  },
  {
    id: 'patrol-drone',
    name: 'Patrol Drone',
    health: 30,
    moves: [
      { name: 'Lock on', block: 4 },
      { name: 'Laser', damage: 12 },
    ],
    parts: 6,
  },
  {
    id: 'welder',
    name: 'Welder',
    health: 40,
    moves: [
      { name: 'Torch', damage: 9 },
      { name: 'Weld', heal: 6, block: 4 },
      { name: 'White heat', damage: 15 },
    ],
    parts: 9,
  },
  {
    id: 'gatekeeper',
    name: 'The Gatekeeper',
    health: 84,
    moves: [
      { name: 'Slam', damage: 10 },
      { name: 'Bar the way', damage: 5, block: 10 },
      { name: 'Key turn', damage: 7 },
      { name: 'Lockdown', damage: 20 },
    ],
    parts: 25,
  },

  // Coolant Circuit
  { id: 'frost-mite', name: 'Frost Mite', health: 29, moves: [{ name: 'Nip', damage: 8 }], parts: 4 },
  {
    id: 'coolant-leech',
    name: 'Coolant Leech',
    health: 46,
    moves: [
      { name: 'Latch on', damage: 9, heal: 5 },
      { name: 'Drain', damage: 15, heal: 5 },
    ],
    parts: 9,
  },
  {
    id: 'cryo-golem',
    name: 'Cryo Golem',
    health: 70,
    moves: [
      { name: 'Freeze over', block: 10 },
      { name: 'Ice fist', damage: 18 },
      { name: 'Avalanche', damage: 27 },
    ],
    parts: 13,
  },
  {
    id: 'absolute-zero',
    name: 'Absolute Zero',
    health: 142,
    moves: [
      { name: 'Cold front', damage: 18 },
      { name: 'Ice wall', block: 14, heal: 4 },
      { name: 'Shatter', damage: 23 },
      { name: 'Total stop', damage: 34 },
    ],
    parts: 35,
  },

  // Garden Circuit
  {
    id: 'vine-crawler',
    name: 'Vine Crawler',
    health: 34,
    moves: [
      { name: 'Grasp', damage: 8 },
      { name: 'Regrow', heal: 6, block: 4 },
    ],
    parts: 7,
  },
  {
    id: 'spore-pod',
    name: 'Spore Pod',
    health: 26,
    moves: [
      { name: 'Swell', block: 6 },
      { name: 'Swell', block: 6 },
      { name: 'Burst', damage: 19 },
    ],
    parts: 7,
  },
  {
    id: 'moss-hulk',
    name: 'Moss Hulk',
    health: 74,
    moves: [
      { name: 'Lumber', damage: 11 },
      { name: 'Soak', heal: 8, block: 6 },
      { name: 'Crush', damage: 22 },
    ],
    parts: 15,
  },
  {
    id: 'root-process',
    name: 'The Root Process',
    health: 142,
    moves: [
      { name: 'Spread', damage: 13, heal: 5 },
      { name: 'Entangle', damage: 16 },
      { name: 'Deep roots', heal: 10, block: 10 },
      { name: 'Kill all', damage: 27 },
    ],
    parts: 45,
  },

  // Dark Circuit
  {
    id: 'shade',
    name: 'Shade',
    health: 36,
    moves: [
      { name: 'Flicker', block: 8 },
      { name: 'Reach', damage: 14 },
    ],
    parts: 9,
  },
  {
    id: 'lurker',
    name: 'Lurker',
    health: 50,
    moves: [
      { name: 'Wait', block: 5 },
      { name: 'Wait', block: 5 },
      { name: 'Ambush', damage: 27 },
    ],
    parts: 12,
  },
  {
    id: 'dim-turret',
    name: 'Dim Turret',
    health: 62,
    moves: [
      { name: 'Blind fire', damage: 11 },
      { name: 'Blind fire', damage: 15 },
      { name: 'Reload', block: 12 },
    ],
    parts: 14,
  },
  {
    id: 'null',
    name: 'Null',
    health: 148,
    moves: [
      { name: 'Erase', damage: 15 },
      { name: 'Undefined', block: 14, heal: 6 },
      { name: 'Void', damage: 18 },
      { name: 'Dereference', damage: 28 },
    ],
    parts: 60,
  },
];

export type EnemyId = string;

export const ENEMIES: Record<EnemyId, Enemy> = Object.fromEntries(LIST.map((e) => [e.id, e]));
