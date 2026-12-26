// Every enemy is plain data. Its picture is in src/art/enemies.ts under the same id.
// Each one needs at least one move that attacks and one that defends.

import type { Area } from './board.ts';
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
  /** The tiles it hits around where you stood when it took aim. A cross if left out. See board.ts. */
  area?: Area;
  /** You moved out of its area, so it does nothing to you. Worked out during a fight. */
  misses?: boolean;
};

/** Whether it goes for the player at all. */
export const isAimed = ({ damage, inflicts }: Move) => damage !== undefined || inflicts !== undefined;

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
    health: 51,
    moves: [
      { name: 'Jolt', damage: 9 },
      { name: 'Raise firewall', damage: 6, block: 5, area: 'row' },
      { name: 'Overload', damage: 22, area: 'square' },
    ],
  },
  {
    id: 'voltage-spike',
    name: 'Voltage Spike',
    type: 'volt',
    health: 20,
    moves: [
      { name: 'Zap', damage: 4, area: 'line' },
      { name: 'Surge guard', block: 4 },
      { name: 'Arc flash', damage: 7 },
    ],
  },
  {
    id: 'packet-sniffer',
    name: 'Packet Sniffer',
    type: 'machine',
    health: 35,
    moves: [
      { name: 'Sniff', damage: 9, area: 'line' },
      { name: 'Encrypt', block: 6 },
      { name: 'Packet loss', damage: 15, area: 'square' },
    ],
  },
  {
    id: 'laser-drone',
    name: 'Laser Drone',
    type: 'machine',
    health: 40,
    moves: [
      { name: 'Lock on', block: 4 },
      { name: 'Laser', damage: 19, area: 'line' },
      { name: 'Strafe', damage: 10, area: 'row' },
    ],
  },
  {
    id: 'arc-welder',
    name: 'Arc Welder',
    type: 'thermal',
    health: 51,
    moves: [
      { name: 'Torch', damage: 11, area: 'line' },
      { name: 'Spot weld', heal: 6, block: 4 },
      { name: 'White heat', damage: 20, area: 'square' },
    ],
  },
  {
    id: 'firewall',
    name: 'The Firewall',
    type: 'machine',
    health: 110,
    moves: [
      { name: 'Packet slam', damage: 14 },
      { name: 'Deny access', damage: 9, block: 10, area: 'row' },
      { name: 'Port scan', damage: 12, area: 'line' },
      { name: 'Lockdown', damage: 28, area: 'room' },
    ],
  },
  {
    id: 'blown-fuse',
    name: 'Blown Fuse',
    type: 'thermal',
    health: 29,
    moves: [
      { name: 'Spark off', damage: 7 },
      { name: 'Trip breaker', block: 6 },
      { name: 'Meltdown', inflicts: { burn: 4 }, area: 'square' },
    ],
  },
  {
    id: 'watchdog',
    name: 'Watchdog',
    type: 'machine',
    health: 46,
    moves: [
      { name: 'Boot up', gains: { power: 2 } },
      { name: 'Force quit', damage: 12 },
      { name: 'Self-test', block: 6 },
      { name: 'Hard reset', damage: 16, area: 'square' },
    ],
  },
  {
    id: 'magnetron',
    name: 'Magnetron',
    type: 'volt',
    health: 37,
    moves: [
      { name: 'Clamp', damage: 8, block: 4, area: 'line' },
      { name: 'Polarize', block: 6, gains: { thorns: 1 } },
      { name: 'Flux pinch', damage: 12, area: 'row' },
    ],
  },
  {
    id: 'packet-mortar',
    name: 'Packet Mortar',
    type: 'artillery',
    health: 28,
    moves: [
      { name: 'Lob', damage: 7 },
      { name: 'Range finder', block: 5 },
      { name: 'Bombard', damage: 12, area: 'square' },
    ],
  },
  // Coolant Circuit
  {
    id: 'cryo-nanite',
    name: 'Cryo Nanite',
    type: 'cryo',
    health: 35,
    moves: [
      { name: 'Micro bite', damage: 11 },
      { name: 'Frost shell', block: 5 },
      { name: 'Swarm', damage: 12, area: 'row' },
    ],
  },
  {
    id: 'heat-sink',
    name: 'Heat Sink',
    type: 'cryo',
    health: 62,
    moves: [
      { name: 'Draw heat', damage: 11, heal: 5, area: 'line' },
      { name: 'Fin guard', block: 8, heal: 3 },
      { name: 'Thermal drain', damage: 18, heal: 5, area: 'square' },
    ],
  },
  {
    id: 'cryo-mainframe',
    name: 'Cryo Mainframe',
    type: 'cryo',
    health: 76,
    moves: [
      { name: 'Deep freeze', block: 10 },
      { name: 'Cold boot', damage: 22, area: 'row' },
      { name: 'System freeze', damage: 32, area: 'room' },
    ],
  },
  {
    id: 'absolute-zero',
    name: 'Absolute Zero',
    type: 'cryo',
    health: 130,
    moves: [
      { name: 'Cold front', damage: 22, area: 'row' },
      { name: 'Ice wall', block: 14, heal: 4 },
      { name: 'Shatter', damage: 28, area: 'square' },
      { name: 'Zero kelvin', damage: 41, area: 'room' },
    ],
  },
  {
    id: 'coolant-spill',
    name: 'Coolant Spill',
    type: 'cryo',
    health: 58,
    moves: [
      { name: 'Leak', damage: 11, inflicts: { chill: 2 } },
      { name: 'Recirculate', heal: 7, block: 5 },
      { name: 'Flood', damage: 23, area: 'row' },
    ],
  },
  {
    id: 'live-conduit',
    name: 'Live Conduit',
    type: 'volt',
    health: 55,
    moves: [
      { name: 'Insulate', block: 6, gains: { power: 2 } },
      { name: 'Discharge', damage: 19, area: 'line' },
      { name: 'Cable whip', damage: 13, inflicts: { shock: 2 }, area: 'row' },
    ],
  },
  {
    id: 'thermal-exhaust',
    name: 'Thermal Exhaust',
    type: 'thermal',
    health: 53,
    moves: [
      { name: 'Hot air', damage: 14, area: 'line' },
      { name: 'Smoke screen', block: 8, inflicts: { weaken: 2 }, area: 'square' },
      { name: 'Vent core', damage: 20, area: 'square' },
    ],
  },
  {
    id: 'frost-howitzer',
    name: 'Frost Howitzer',
    type: 'artillery',
    health: 36,
    moves: [
      { name: 'Calibrate', block: 6 },
      { name: 'Ice shell', damage: 11, inflicts: { chill: 2 } },
      { name: 'Hailstorm', damage: 15, area: 'square' },
    ],
  },
  // Garden Circuit
  {
    id: 'wire-stripper',
    name: 'Wire Stripper',
    type: 'toxic',
    health: 41,
    moves: [
      { name: 'Strip', damage: 10, area: 'line' },
      { name: 'Splice', heal: 6, block: 4 },
      { name: 'Short out', damage: 11 },
    ],
  },
  {
    id: 'malware-pod',
    name: 'Malware Pod',
    type: 'toxic',
    health: 31,
    moves: [
      { name: 'Compress', block: 6 },
      { name: 'Sandbox', block: 6 },
      { name: 'Payload', damage: 23, area: 'square' },
    ],
  },
  {
    id: 'corroded-server',
    name: 'Corroded Server',
    type: 'toxic',
    health: 76,
    moves: [
      { name: 'Rack slam', damage: 13 },
      { name: 'Restore backup', heal: 8, block: 6 },
      { name: 'Server crash', damage: 25, area: 'square' },
    ],
  },
  {
    id: 'root-process',
    name: 'The Root Process',
    type: 'toxic',
    health: 139,
    moves: [
      { name: 'Fork', damage: 16, heal: 5, area: 'line' },
      { name: 'Hijack thread', damage: 19, area: 'row' },
      { name: 'Root access', heal: 10, block: 10 },
      { name: 'Kill all', damage: 32, area: 'room' },
    ],
  },
  {
    id: 'pin-crusher',
    name: 'Pin Crusher',
    type: 'toxic',
    health: 50,
    moves: [
      { name: 'Raise pins', block: 8, gains: { thorns: 2 } },
      { name: 'Bend pins', damage: 17 },
      { name: 'Press fit', damage: 22, area: 'square' },
    ],
  },
  {
    id: 'spam-relay',
    name: 'Spam Relay',
    type: 'toxic',
    health: 34,
    moves: [
      { name: 'Junk mail', damage: 6, inflicts: { poison: 2 }, area: 'row' },
      { name: 'Spam filter', block: 7, inflicts: { weaken: 2 }, area: 'room' },
      { name: 'Phishing', damage: 11, area: 'line' },
    ],
  },
  {
    id: 'memory-dump',
    name: 'Memory Dump',
    type: 'thermal',
    health: 70,
    moves: [
      { name: 'Overwrite', damage: 7, inflicts: { burn: 3 } },
      { name: 'Defragment', heal: 8, inflicts: { poison: 2 }, area: 'square' },
      { name: 'Stack overflow', damage: 20, area: 'square' },
    ],
  },
  {
    id: 'spam-cannon',
    name: 'Spam Cannon',
    type: 'artillery',
    health: 36,
    moves: [
      { name: 'Bulk mail', damage: 9, inflicts: { poison: 1 } },
      { name: 'Load list', block: 7 },
      { name: 'Mail bomb', damage: 16, area: 'square' },
    ],
  },
  // Dark Circuit
  {
    id: 'ghost-process',
    name: 'Ghost Process',
    type: 'void',
    health: 43,
    moves: [
      { name: 'Run hidden', block: 8 },
      { name: 'Hang', damage: 17 },
      { name: 'Orphan thread', damage: 13, area: 'line' },
    ],
  },
  {
    id: 'sleeper-daemon',
    name: 'Sleeper Daemon',
    type: 'void',
    health: 60,
    moves: [
      { name: 'Sleep mode', block: 5 },
      { name: 'Listen', block: 5 },
      { name: 'Wake on LAN', damage: 32, area: 'square' },
    ],
  },
  {
    id: 'stealth-turret',
    name: 'Stealth Turret',
    type: 'machine',
    health: 70,
    moves: [
      { name: 'Blind fire', damage: 13, area: 'row' },
      { name: 'Burst fire', damage: 18, area: 'line' },
      { name: 'Reload', block: 12 },
    ],
  },
  {
    id: 'null-pointer',
    name: 'Null Pointer',
    type: 'void',
    health: 178,
    moves: [
      { name: 'Erase', damage: 18 },
      { name: 'Undefined', block: 14, heal: 6 },
      { name: 'Segfault', damage: 22, area: 'row' },
      { name: 'Dereference', damage: 32, area: 'room' },
    ],
  },
  {
    id: 'signal-jammer',
    name: 'Signal Jammer',
    type: 'volt',
    health: 41,
    moves: [
      { name: 'White noise', damage: 7, inflicts: { shock: 3 }, area: 'square' },
      { name: 'Shielding', block: 7 },
      { name: 'Feedback loop', damage: 16 },
    ],
  },
  {
    id: 'faulty-storage',
    name: 'Faulty Storage',
    type: 'machine',
    health: 82,
    moves: [
      { name: 'Spin up', block: 10, gains: { power: 3 } },
      { name: 'Head crash', damage: 17, area: 'line' },
      { name: 'Bad sector', damage: 24, area: 'square' },
    ],
  },
  {
    id: 'dead-pixel',
    name: 'Dead Pixel',
    type: 'void',
    health: 55,
    moves: [
      { name: 'Ghosting', damage: 11, inflicts: { poison: 2 }, area: 'row' },
      { name: 'Blank out', block: 12 },
      { name: 'Corrupt', damage: 20, inflicts: { burn: 2 } },
    ],
  },
  {
    id: 'orbital-relay',
    name: 'Orbital Relay',
    type: 'artillery',
    health: 44,
    moves: [
      { name: 'Uplink', block: 8 },
      { name: 'Ping', damage: 12 },
      { name: 'Orbital strike', damage: 20, area: 'square' },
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
    move.misses && 'misses you',
    !move.misses && move.damage !== undefined && `${move.damage} damage`,
    move.block && `${move.block} block`,
    move.heal && `heals ${move.heal}`,
    ...describeStatuses(move.gains),
    ...describeStatuses(move.misses ? {} : move.inflicts).map((text) => `${text} on you`),
  ].filter(Boolean);
  return effects.length > 0 ? `${move.name}: ${effects.join(', ')}` : move.name;
}
