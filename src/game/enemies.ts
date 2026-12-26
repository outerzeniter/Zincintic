// Every enemy is plain data. Its picture is in src/art/enemies.ts under the same id.
// Each one needs at least one move that attacks and one that defends.

import { type Statuses, STATUSES, type StatusId } from './statuses.ts';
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
};

const LIST: Enemy[] = [
  // Starter Circuit
  {
    id: 'sentry-node',
    name: 'Sentry Node',
    type: 'machine',
    health: 46,
    moves: [
      { name: 'Jolt', damage: 8 },
      { name: 'Raise firewall', damage: 5, block: 5 },
      { name: 'Overload', damage: 20 },
    ],
  },
  {
    id: 'voltage-spike',
    name: 'Voltage Spike',
    type: 'volt',
    health: 18,
    moves: [
      { name: 'Zap', damage: 4 },
      { name: 'Surge guard', block: 4 },
      { name: 'Arc flash', damage: 6 },
    ],
  },
  {
    id: 'packet-sniffer',
    name: 'Packet Sniffer',
    type: 'machine',
    health: 32,
    moves: [
      { name: 'Sniff', damage: 8 },
      { name: 'Encrypt', block: 6 },
      { name: 'Packet loss', damage: 14 },
    ],
  },
  {
    id: 'laser-drone',
    name: 'Laser Drone',
    type: 'machine',
    health: 36,
    moves: [
      { name: 'Lock on', block: 4 },
      { name: 'Laser', damage: 17 },
      { name: 'Strafe', damage: 9 },
    ],
  },
  {
    id: 'arc-welder',
    name: 'Arc Welder',
    type: 'thermal',
    health: 46,
    moves: [
      { name: 'Torch', damage: 10 },
      { name: 'Spot weld', heal: 6, block: 4 },
      { name: 'White heat', damage: 18 },
    ],
  },
  {
    id: 'firewall',
    name: 'The Firewall',
    type: 'machine',
    health: 100,
    moves: [
      { name: 'Packet slam', damage: 13 },
      { name: 'Deny access', damage: 8, block: 10 },
      { name: 'Port scan', damage: 11 },
      { name: 'Lockdown', damage: 25 },
    ],
  },
  {
    id: 'blown-fuse',
    name: 'Blown Fuse',
    type: 'thermal',
    health: 26,
    moves: [
      { name: 'Spark off', damage: 6 },
      { name: 'Trip breaker', block: 6 },
      { name: 'Meltdown', inflicts: { burn: 4 } },
    ],
  },
  {
    id: 'watchdog',
    name: 'Watchdog',
    type: 'machine',
    health: 42,
    moves: [
      { name: 'Boot up', gains: { power: 2 } },
      { name: 'Force quit', damage: 11 },
      { name: 'Self-test', block: 6 },
      { name: 'Hard reset', damage: 15 },
    ],
  },
  {
    id: 'magnetron',
    name: 'Magnetron',
    type: 'volt',
    health: 34,
    moves: [
      { name: 'Clamp', damage: 7, block: 4 },
      { name: 'Polarize', block: 6, gains: { thorns: 1 } },
      { name: 'Flux pinch', damage: 11 },
    ],
  },
  // Coolant Circuit
  {
    id: 'cryo-nanite',
    name: 'Cryo Nanite',
    type: 'cryo',
    health: 29,
    moves: [
      { name: 'Micro bite', damage: 9 },
      { name: 'Frost shell', block: 5 },
      { name: 'Swarm', damage: 10 },
    ],
  },
  {
    id: 'heat-sink',
    name: 'Heat Sink',
    type: 'cryo',
    health: 52,
    moves: [
      { name: 'Draw heat', damage: 9, heal: 5 },
      { name: 'Fin guard', block: 8, heal: 3 },
      { name: 'Thermal drain', damage: 15, heal: 5 },
    ],
  },
  {
    id: 'cryo-mainframe',
    name: 'Cryo Mainframe',
    type: 'cryo',
    health: 70,
    moves: [
      { name: 'Deep freeze', block: 10 },
      { name: 'Cold boot', damage: 18 },
      { name: 'System freeze', damage: 27 },
    ],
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
      { name: 'Zero kelvin', damage: 34 },
    ],
  },
  {
    id: 'coolant-spill',
    name: 'Coolant Spill',
    type: 'cryo',
    health: 48,
    moves: [
      { name: 'Leak', damage: 9, inflicts: { chill: 2 } },
      { name: 'Recirculate', heal: 7, block: 5 },
      { name: 'Flood', damage: 19 },
    ],
  },
  {
    id: 'live-conduit',
    name: 'Live Conduit',
    type: 'volt',
    health: 46,
    moves: [
      { name: 'Insulate', block: 6, gains: { power: 2 } },
      { name: 'Discharge', damage: 16 },
      { name: 'Cable whip', damage: 11, inflicts: { shock: 2 } },
    ],
  },
  {
    id: 'thermal-exhaust',
    name: 'Thermal Exhaust',
    type: 'thermal',
    health: 44,
    moves: [
      { name: 'Hot air', damage: 12 },
      { name: 'Smoke screen', block: 8, inflicts: { weaken: 2 } },
      { name: 'Vent core', damage: 17 },
    ],
  },
  // Garden Circuit
  {
    id: 'wire-stripper',
    name: 'Wire Stripper',
    type: 'toxic',
    health: 34,
    moves: [
      { name: 'Strip', damage: 8 },
      { name: 'Splice', heal: 6, block: 4 },
      { name: 'Short out', damage: 9 },
    ],
  },
  {
    id: 'malware-pod',
    name: 'Malware Pod',
    type: 'toxic',
    health: 26,
    moves: [
      { name: 'Compress', block: 6 },
      { name: 'Sandbox', block: 6 },
      { name: 'Payload', damage: 19 },
    ],
  },
  {
    id: 'corroded-server',
    name: 'Corroded Server',
    type: 'toxic',
    health: 70,
    moves: [
      { name: 'Rack slam', damage: 11 },
      { name: 'Restore backup', heal: 8, block: 6 },
      { name: 'Server crash', damage: 21 },
    ],
  },
  {
    id: 'root-process',
    name: 'The Root Process',
    type: 'toxic',
    health: 116,
    moves: [
      { name: 'Fork', damage: 13, heal: 5 },
      { name: 'Hijack thread', damage: 16 },
      { name: 'Root access', heal: 10, block: 10 },
      { name: 'Kill all', damage: 27 },
    ],
  },
  {
    id: 'pin-crusher',
    name: 'Pin Crusher',
    type: 'toxic',
    health: 42,
    moves: [
      { name: 'Raise pins', block: 8, gains: { thorns: 2 } },
      { name: 'Bend pins', damage: 14 },
      { name: 'Press fit', damage: 18 },
    ],
  },
  {
    id: 'spam-relay',
    name: 'Spam Relay',
    type: 'toxic',
    health: 28,
    moves: [
      { name: 'Junk mail', damage: 5, inflicts: { poison: 2 } },
      { name: 'Spam filter', block: 7, inflicts: { weaken: 2 } },
      { name: 'Phishing', damage: 9 },
    ],
  },
  {
    id: 'memory-dump',
    name: 'Memory Dump',
    type: 'thermal',
    health: 58,
    moves: [
      { name: 'Overwrite', damage: 6, inflicts: { burn: 3 } },
      { name: 'Defragment', heal: 8, inflicts: { poison: 2 } },
      { name: 'Stack overflow', damage: 17 },
    ],
  },
  // Dark Circuit
  {
    id: 'ghost-process',
    name: 'Ghost Process',
    type: 'void',
    health: 36,
    moves: [
      { name: 'Run hidden', block: 8 },
      { name: 'Hang', damage: 14 },
      { name: 'Orphan thread', damage: 11 },
    ],
  },
  {
    id: 'sleeper-daemon',
    name: 'Sleeper Daemon',
    type: 'void',
    health: 50,
    moves: [
      { name: 'Sleep mode', block: 5 },
      { name: 'Listen', block: 5 },
      { name: 'Wake on LAN', damage: 27 },
    ],
  },
  {
    id: 'stealth-turret',
    name: 'Stealth Turret',
    type: 'machine',
    health: 58,
    moves: [
      { name: 'Blind fire', damage: 11 },
      { name: 'Burst fire', damage: 15 },
      { name: 'Reload', block: 12 },
    ],
  },
  {
    id: 'null-pointer',
    name: 'Null Pointer',
    type: 'void',
    health: 148,
    moves: [
      { name: 'Erase', damage: 15 },
      { name: 'Undefined', block: 14, heal: 6 },
      { name: 'Segfault', damage: 18 },
      { name: 'Dereference', damage: 27 },
    ],
  },
  {
    id: 'signal-jammer',
    name: 'Signal Jammer',
    type: 'volt',
    health: 34,
    moves: [
      { name: 'White noise', damage: 6, inflicts: { shock: 3 } },
      { name: 'Shielding', block: 7 },
      { name: 'Feedback loop', damage: 13 },
    ],
  },
  {
    id: 'faulty-storage',
    name: 'Faulty Storage',
    type: 'machine',
    health: 68,
    moves: [
      { name: 'Spin up', block: 10, gains: { power: 3 } },
      { name: 'Head crash', damage: 14 },
      { name: 'Bad sector', damage: 20 },
    ],
  },
  {
    id: 'dead-pixel',
    name: 'Dead Pixel',
    type: 'void',
    health: 46,
    moves: [
      { name: 'Ghosting', damage: 9, inflicts: { poison: 2 } },
      { name: 'Blank out', block: 12 },
      { name: 'Corrupt', damage: 17, inflicts: { burn: 2 } },
    ],
  },
];

export type EnemyId = string;

export const ENEMIES: Record<EnemyId, Enemy> = Object.fromEntries(LIST.map((e) => [e.id, e]));

const describeStatuses = (statuses: Statuses = {}) =>
  (Object.entries(statuses) as [StatusId, number][]).map(([id, amount]) => STATUSES[id].text(amount));

/** Such as "Torch: 10 damage, burn 2 on you". */
export function describeMove(move: Move): string {
  const effects = [
    move.damage !== undefined && `${move.damage} damage`,
    move.block && `${move.block} block`,
    move.heal && `heals ${move.heal}`,
    ...describeStatuses(move.gains),
    ...describeStatuses(move.inflicts).map((text) => `${text} on you`),
  ].filter(Boolean);
  return effects.length > 0 ? `${move.name}: ${effects.join(', ')}` : move.name;
}
