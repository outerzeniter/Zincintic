// Every enemy is plain data. Its picture is in src/art/enemies.ts under the same id.

import type { Statuses } from './statuses.ts';
import type { EnemyType } from './types.ts';

export type Move = {
  name: string;
  damage?: number;
  block?: number;
  heal?: number;
  /** Statuses it gives itself, such as thorns or power. */
  gains?: Statuses;
  /** Statuses it puts on the player, even through block. */
  inflicts?: Statuses;
};

export type Enemy = {
  id: string;
  name: string;
  /** Its type gives it an effect of its own. See types.ts. */
  type: EnemyType;
  /** The id of extra gear, given out when a room is opened. See enemyGear.ts. */
  gear?: string;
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
    type: 'machine',
    health: 46,
    moves: [
      { name: 'Jolt', damage: 8 },
      { name: 'Shield up', damage: 5, block: 5 },
      { name: 'Overload', damage: 20 },
    ],
    parts: 8,
  },
  { id: 'spark-bug', name: 'Spark Bug', type: 'volt', health: 18, moves: [{ name: 'Zap', damage: 4 }], parts: 2 },
  {
    id: 'wire-rat',
    name: 'Wire Rat',
    type: 'machine',
    health: 32,
    moves: [
      { name: 'Gnaw', damage: 8 },
      { name: 'Scurry', block: 6 },
      { name: 'Bite', damage: 14 },
    ],
    parts: 5,
  },
  {
    id: 'patrol-drone',
    name: 'Patrol Drone',
    type: 'machine',
    health: 36,
    moves: [
      { name: 'Lock on', block: 4 },
      { name: 'Laser', damage: 17 },
    ],
    parts: 6,
  },
  {
    id: 'welder',
    name: 'Welder',
    type: 'thermal',
    health: 46,
    moves: [
      { name: 'Torch', damage: 10 },
      { name: 'Weld', heal: 6, block: 4 },
      { name: 'White heat', damage: 18 },
    ],
    parts: 9,
  },
  {
    id: 'gatekeeper',
    name: 'The Gatekeeper',
    type: 'machine',
    health: 100,
    moves: [
      { name: 'Slam', damage: 13 },
      { name: 'Bar the way', damage: 8, block: 10 },
      { name: 'Key turn', damage: 11 },
      { name: 'Lockdown', damage: 25 },
    ],
    parts: 25,
  },

  {
    id: 'fuse-imp',
    name: 'Fuse Imp',
    type: 'thermal',
    health: 26,
    moves: [
      { name: 'Flick', damage: 6 },
      { name: 'Kindle', inflicts: { burn: 4 } },
    ],
    parts: 4,
  },
  {
    id: 'scrap-hound',
    name: 'Scrap Hound',
    type: 'machine',
    health: 42,
    moves: [
      { name: 'Snarl', gains: { power: 2 } },
      { name: 'Bite', damage: 11 },
      { name: 'Shake', damage: 15 },
    ],
    parts: 7,
  },
  {
    id: 'mag-crab',
    name: 'Mag Crab',
    type: 'volt',
    health: 34,
    moves: [
      { name: 'Clamp', damage: 7, block: 4 },
      { name: 'Bristle', block: 6, gains: { thorns: 1 } },
      { name: 'Pinch', damage: 11 },
    ],
    parts: 7,
  },

  // Coolant Circuit
  { id: 'frost-mite', name: 'Frost Mite', type: 'cryo', health: 29, moves: [{ name: 'Nip', damage: 9 }], parts: 4 },
  {
    id: 'coolant-leech',
    name: 'Coolant Leech',
    type: 'cryo',
    health: 52,
    moves: [
      { name: 'Latch on', damage: 9, heal: 5 },
      { name: 'Drain', damage: 15, heal: 5 },
    ],
    parts: 9,
  },
  {
    id: 'cryo-golem',
    name: 'Cryo Golem',
    type: 'cryo',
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
    type: 'cryo',
    health: 132,
    moves: [
      { name: 'Cold front', damage: 18 },
      { name: 'Ice wall', block: 14, heal: 4 },
      { name: 'Shatter', damage: 23 },
      { name: 'Total stop', damage: 34 },
    ],
    parts: 35,
  },

  {
    id: 'slush-slime',
    name: 'Slush Slime',
    type: 'cryo',
    health: 48,
    moves: [
      { name: 'Ooze', damage: 9, inflicts: { chill: 2 } },
      { name: 'Reform', heal: 7, block: 5 },
      { name: 'Engulf', damage: 19 },
    ],
    parts: 8,
  },
  {
    id: 'pipe-eel',
    name: 'Pipe Eel',
    type: 'volt',
    health: 46,
    moves: [
      { name: 'Coil', block: 6, gains: { power: 2 } },
      { name: 'Discharge', damage: 16 },
      { name: 'Whip', damage: 11, inflicts: { shock: 2 } },
    ],
    parts: 9,
  },
  {
    id: 'steam-wraith',
    name: 'Steam Wraith',
    type: 'thermal',
    health: 44,
    moves: [
      { name: 'Scald', damage: 12 },
      { name: 'Fog', block: 8, inflicts: { weaken: 2 } },
      { name: 'Vent', damage: 17 },
    ],
    parts: 10,
  },

  // Garden Circuit
  {
    id: 'vine-crawler',
    name: 'Vine Crawler',
    type: 'toxic',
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
    type: 'toxic',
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
    type: 'toxic',
    health: 74,
    moves: [
      { name: 'Lumber', damage: 11 },
      { name: 'Soak', heal: 8, block: 6 },
      { name: 'Crush', damage: 21 },
    ],
    parts: 15,
  },
  {
    id: 'root-process',
    name: 'The Root Process',
    type: 'toxic',
    health: 126,
    moves: [
      { name: 'Spread', damage: 13, heal: 5 },
      { name: 'Entangle', damage: 16 },
      { name: 'Deep roots', heal: 10, block: 10 },
      { name: 'Kill all', damage: 27 },
    ],
    parts: 45,
  },

  {
    id: 'thorn-beetle',
    name: 'Thorn Beetle',
    type: 'toxic',
    health: 42,
    moves: [
      { name: 'Raise spikes', block: 8, gains: { thorns: 2 } },
      { name: 'Ram', damage: 14 },
      { name: 'Gore', damage: 18 },
    ],
    parts: 9,
  },
  {
    id: 'pollen-moth',
    name: 'Pollen Moth',
    type: 'toxic',
    health: 28,
    moves: [
      { name: 'Dust', damage: 5, inflicts: { poison: 2 } },
      { name: 'Flutter', block: 7, inflicts: { weaken: 2 } },
    ],
    parts: 7,
  },
  {
    id: 'compost-heap',
    name: 'Compost Heap',
    type: 'thermal',
    health: 58,
    moves: [
      { name: 'Smolder', damage: 6, inflicts: { burn: 3 } },
      { name: 'Rot', heal: 8, inflicts: { poison: 2 } },
      { name: 'Collapse', damage: 17 },
    ],
    parts: 13,
  },

  // Dark Circuit
  {
    id: 'shade',
    name: 'Shade',
    type: 'void',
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
    type: 'void',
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
    type: 'machine',
    health: 58,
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
    type: 'void',
    health: 148,
    moves: [
      { name: 'Erase', damage: 15 },
      { name: 'Undefined', block: 14, heal: 6 },
      { name: 'Void', damage: 18 },
      { name: 'Dereference', damage: 27 },
    ],
    parts: 60,
  },
  {
    id: 'static-bat',
    name: 'Static Bat',
    type: 'volt',
    health: 34,
    moves: [
      { name: 'Screech', damage: 6, inflicts: { shock: 3 } },
      { name: 'Dive', damage: 13 },
    ],
    parts: 9,
  },
  {
    id: 'false-chest',
    name: 'False Chest',
    type: 'machine',
    health: 68,
    moves: [
      { name: 'Sit still', block: 10, gains: { power: 3 } },
      { name: 'Snap shut', damage: 14 },
      { name: 'Chew', damage: 20 },
    ],
    parts: 16,
  },
  {
    id: 'dead-pixel',
    name: 'Dead Pixel',
    type: 'void',
    health: 46,
    moves: [
      { name: 'Smear', damage: 9, inflicts: { poison: 2 } },
      { name: 'Blink out', block: 12 },
      { name: 'Corrupt', damage: 17, inflicts: { burn: 2 } },
    ],
    parts: 13,
  },
];

export type EnemyId = string;

export const ENEMIES: Record<EnemyId, Enemy> = Object.fromEntries(LIST.map((e) => [e.id, e]));
