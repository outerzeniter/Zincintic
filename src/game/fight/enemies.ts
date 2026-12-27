// Every enemy is plain data. Its picture is in src/art/enemies/ under the same id.
// Each one needs at least one move that attacks and one that defends. A support helps its team instead.

import type { Area } from './board.ts';
import type { EnemyType } from './enemyTypes.ts';
import type { RoleId } from './roles.ts';
import { type Statuses, STATUSES, type StatusId } from './statuses.ts';

export type Move = {
  name: string;
  damage?: number;
  block?: number;
  heal?: number;
  /** Statuses it gives itself, such as thorns or power. */
  gains?: Statuses;
  /** Statuses it puts on the player, even through block. */
  inflicts?: Statuses;
  /** What it gives every other enemy. */
  helps?: { block?: number; heal?: number; gains?: Statuses };
  /** Hits the tiles around the enemy itself, or the ones around you. Left out, its role decides. */
  from?: 'close' | 'far';
  /** How many tiles around the enemy a close attack hits. 1 if left out. */
  reach?: number;
  /** The tiles a far attack hits around where you stood when it took aim. A cross if left out. See board.ts. */
  area?: Area;
  /** Why it does nothing to you where you stand. Worked out during a fight. */
  misses?: string;
};

/** Whether it goes for the player at all. */
export const isAimed = ({ damage, inflicts }: Move) => damage !== undefined || inflicts !== undefined;

export type Enemy = {
  id: string;
  name: string;
  role: RoleId;
  /** Its type gives it an effect of its own. See enemyTypes.ts. */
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
    role: 'melee',
    type: 'machine',
    health: 51,
    moves: [
      { name: 'Jolt', damage: 13 },
      { name: 'Raise firewall', damage: 8, block: 5, reach: 2 },
      { name: 'Overload', damage: 31, reach: 2 },
    ],
  },
  {
    id: 'voltage-spike',
    name: 'Voltage Spike',
    role: 'ranged',
    type: 'volt',
    health: 20,
    moves: [
      { name: 'Zap', damage: 5, area: 'line' },
      { name: 'Surge guard', block: 4 },
      { name: 'Arc flash', damage: 9 },
    ],
  },
  {
    id: 'packet-sniffer',
    name: 'Packet Sniffer',
    role: 'melee',
    type: 'machine',
    health: 35,
    moves: [
      { name: 'Sniff', damage: 13 },
      { name: 'Encrypt', block: 6 },
      { name: 'Packet loss', damage: 21, reach: 2 },
    ],
  },
  {
    id: 'laser-drone',
    name: 'Laser Drone',
    role: 'ranged',
    type: 'machine',
    health: 40,
    moves: [
      { name: 'Lock on', block: 4 },
      { name: 'Laser', damage: 25, area: 'line' },
      { name: 'Strafe', damage: 13, area: 'row' },
    ],
  },
  {
    id: 'arc-welder',
    name: 'Arc Welder',
    role: 'melee',
    type: 'thermal',
    health: 51,
    moves: [
      { name: 'Torch', damage: 15 },
      { name: 'Spot weld', heal: 6, block: 4 },
      { name: 'White heat', damage: 28, reach: 2 },
    ],
  },
  {
    id: 'firewall',
    name: 'The Firewall',
    role: 'melee',
    type: 'machine',
    health: 110,
    moves: [
      { name: 'Packet slam', damage: 20 },
      { name: 'Deny access', damage: 13, block: 10, area: 'row', from: 'far' },
      { name: 'Port scan', damage: 17, area: 'line', from: 'far' },
      { name: 'Lockdown', damage: 39, area: 'room' },
    ],
  },
  {
    id: 'blown-fuse',
    name: 'Blown Fuse',
    role: 'melee',
    type: 'thermal',
    health: 29,
    moves: [
      { name: 'Spark off', damage: 10 },
      { name: 'Trip breaker', block: 6 },
      { name: 'Meltdown', inflicts: { burn: 4 }, reach: 2 },
    ],
  },
  {
    id: 'watchdog',
    name: 'Watchdog',
    role: 'melee',
    type: 'machine',
    health: 46,
    moves: [
      { name: 'Boot up', gains: { power: 2 } },
      { name: 'Force quit', damage: 17 },
      { name: 'Self-test', block: 6 },
      { name: 'Hard reset', damage: 22, reach: 2 },
    ],
  },
  {
    id: 'magnetron',
    name: 'Magnetron',
    role: 'ranged',
    type: 'volt',
    health: 37,
    moves: [
      { name: 'Clamp', damage: 10, block: 4, area: 'line' },
      { name: 'Polarize', block: 6, gains: { thorns: 1 } },
      { name: 'Flux pinch', damage: 16, area: 'row' },
    ],
  },
  {
    id: 'packet-mortar',
    name: 'Packet Mortar',
    role: 'ranged',
    type: 'artillery',
    health: 28,
    moves: [
      { name: 'Lob', damage: 9 },
      { name: 'Range finder', block: 5 },
      { name: 'Bombard', damage: 16, area: 'square' },
    ],
  },
  {
    id: 'patch-bot',
    name: 'Patch Bot',
    role: 'support',
    type: 'machine',
    health: 26,
    moves: [
      { name: 'Hotfix', helps: { block: 5 } },
      { name: 'Throttle', damage: 5, inflicts: { weaken: 2 } },
      { name: 'Restore', helps: { heal: 5 } },
    ],
  },
  // Coolant Circuit
  {
    id: 'cryo-nanite',
    name: 'Cryo Nanite',
    role: 'melee',
    type: 'cryo',
    health: 35,
    moves: [
      { name: 'Micro bite', damage: 15 },
      { name: 'Frost shell', block: 5 },
      { name: 'Swarm', damage: 17, reach: 2 },
    ],
  },
  {
    id: 'heat-sink',
    name: 'Heat Sink',
    role: 'melee',
    type: 'cryo',
    health: 62,
    moves: [
      { name: 'Draw heat', damage: 15, heal: 5 },
      { name: 'Fin guard', block: 8, heal: 3 },
      { name: 'Thermal drain', damage: 25, heal: 5, reach: 2 },
    ],
  },
  {
    id: 'cryo-mainframe',
    name: 'Cryo Mainframe',
    role: 'melee',
    type: 'cryo',
    health: 76,
    moves: [
      { name: 'Deep freeze', block: 10 },
      { name: 'Cold boot', damage: 31, area: 'row', from: 'far' },
      { name: 'System freeze', damage: 45, area: 'room' },
    ],
  },
  {
    id: 'absolute-zero',
    name: 'Absolute Zero',
    role: 'melee',
    type: 'cryo',
    health: 130,
    moves: [
      { name: 'Cold front', damage: 29, area: 'row', from: 'far' },
      { name: 'Ice wall', block: 14, heal: 4 },
      { name: 'Shatter', damage: 36, reach: 2 },
      { name: 'Zero kelvin', damage: 52, area: 'room' },
    ],
  },
  {
    id: 'coolant-spill',
    name: 'Coolant Spill',
    role: 'melee',
    type: 'cryo',
    health: 58,
    moves: [
      { name: 'Leak', damage: 15, inflicts: { chill: 2 } },
      { name: 'Recirculate', heal: 7, block: 5 },
      { name: 'Flood', damage: 32, reach: 2 },
    ],
  },
  {
    id: 'live-conduit',
    name: 'Live Conduit',
    role: 'melee',
    type: 'volt',
    health: 55,
    moves: [
      { name: 'Insulate', block: 6, gains: { power: 2 } },
      { name: 'Discharge', damage: 27, area: 'line', from: 'far' },
      { name: 'Cable whip', damage: 18, inflicts: { shock: 2 }, reach: 2 },
    ],
  },
  {
    id: 'thermal-exhaust',
    name: 'Thermal Exhaust',
    role: 'ranged',
    type: 'thermal',
    health: 53,
    moves: [
      { name: 'Hot air', damage: 18, area: 'line' },
      { name: 'Smoke screen', block: 8, inflicts: { weaken: 2 }, area: 'square' },
      { name: 'Vent core', damage: 26, area: 'square' },
    ],
  },
  {
    id: 'frost-howitzer',
    name: 'Frost Howitzer',
    role: 'ranged',
    type: 'artillery',
    health: 36,
    moves: [
      { name: 'Calibrate', block: 6 },
      { name: 'Ice shell', damage: 14, inflicts: { chill: 2 } },
      { name: 'Hailstorm', damage: 20, area: 'square' },
    ],
  },
  {
    id: 'coolant-pump',
    name: 'Coolant Pump',
    role: 'support',
    type: 'cryo',
    health: 34,
    moves: [
      { name: 'Circulate', helps: { heal: 6 } },
      { name: 'Flash chill', damage: 6, inflicts: { chill: 2, weaken: 2 } },
      { name: 'Pressurize', block: 4, helps: { block: 6 } },
    ],
  },
  // Garden Circuit
  {
    id: 'wire-stripper',
    name: 'Wire Stripper',
    role: 'melee',
    type: 'toxic',
    health: 41,
    moves: [
      { name: 'Strip', damage: 14 },
      { name: 'Splice', heal: 6, block: 4 },
      { name: 'Short out', damage: 15 },
    ],
  },
  {
    id: 'malware-pod',
    name: 'Malware Pod',
    role: 'ranged',
    type: 'toxic',
    health: 31,
    moves: [
      { name: 'Compress', block: 6 },
      { name: 'Sandbox', block: 6 },
      { name: 'Payload', damage: 30, area: 'square' },
    ],
  },
  {
    id: 'corroded-server',
    name: 'Corroded Server',
    role: 'melee',
    type: 'toxic',
    health: 76,
    moves: [
      { name: 'Rack slam', damage: 18 },
      { name: 'Restore backup', heal: 8, block: 6 },
      { name: 'Server crash', damage: 35, reach: 2 },
    ],
  },
  {
    id: 'root-process',
    name: 'The Root Process',
    role: 'melee',
    type: 'toxic',
    health: 139,
    moves: [
      { name: 'Fork', damage: 19, heal: 5, area: 'line', from: 'far' },
      { name: 'Hijack thread', damage: 24, area: 'row', from: 'far' },
      { name: 'Root access', heal: 10, block: 10 },
      { name: 'Kill all', damage: 40, area: 'room' },
    ],
  },
  {
    id: 'pin-crusher',
    name: 'Pin Crusher',
    role: 'melee',
    type: 'toxic',
    health: 50,
    moves: [
      { name: 'Raise pins', block: 8, gains: { thorns: 2 } },
      { name: 'Bend pins', damage: 24 },
      { name: 'Press fit', damage: 31, reach: 2 },
    ],
  },
  {
    id: 'spam-relay',
    name: 'Spam Relay',
    role: 'support',
    type: 'toxic',
    health: 34,
    moves: [
      { name: 'Junk mail', damage: 8, inflicts: { poison: 2 }, area: 'row' },
      { name: 'Spam filter', block: 4, helps: { block: 6 } },
      { name: 'Phishing', inflicts: { weaken: 3, shock: 2 }, area: 'square' },
      { name: 'Reply all', helps: { heal: 6 } },
    ],
  },
  {
    id: 'memory-dump',
    name: 'Memory Dump',
    role: 'ranged',
    type: 'thermal',
    health: 70,
    moves: [
      { name: 'Overwrite', damage: 9, inflicts: { burn: 3 } },
      { name: 'Defragment', heal: 8, inflicts: { poison: 2 }, area: 'square' },
      { name: 'Stack overflow', damage: 26, area: 'square' },
    ],
  },
  {
    id: 'spam-cannon',
    name: 'Spam Cannon',
    role: 'ranged',
    type: 'artillery',
    health: 36,
    moves: [
      { name: 'Bulk mail', damage: 12, inflicts: { poison: 1 } },
      { name: 'Load list', block: 7 },
      { name: 'Mail bomb', damage: 21, area: 'square' },
    ],
  },
  // Dark Circuit
  {
    id: 'ghost-process',
    name: 'Ghost Process',
    role: 'melee',
    type: 'void',
    health: 43,
    moves: [
      { name: 'Run hidden', block: 8 },
      { name: 'Hang', damage: 24 },
      { name: 'Orphan thread', damage: 18 },
    ],
  },
  {
    id: 'sleeper-daemon',
    name: 'Sleeper Daemon',
    role: 'melee',
    type: 'void',
    health: 60,
    moves: [
      { name: 'Sleep mode', block: 5 },
      { name: 'Listen', block: 5 },
      { name: 'Wake on LAN', damage: 45, reach: 2 },
    ],
  },
  {
    id: 'stealth-turret',
    name: 'Stealth Turret',
    role: 'ranged',
    type: 'machine',
    health: 70,
    moves: [
      { name: 'Blind fire', damage: 17, area: 'row' },
      { name: 'Burst fire', damage: 23, area: 'line' },
      { name: 'Reload', block: 12 },
    ],
  },
  {
    id: 'null-pointer',
    name: 'Null Pointer',
    role: 'melee',
    type: 'void',
    health: 178,
    moves: [
      { name: 'Erase', damage: 25 },
      { name: 'Undefined', block: 14, heal: 6 },
      { name: 'Segfault', damage: 31, area: 'row', from: 'far' },
      { name: 'Dereference', damage: 45, area: 'room' },
    ],
  },
  {
    id: 'signal-jammer',
    name: 'Signal Jammer',
    role: 'support',
    type: 'volt',
    health: 41,
    moves: [
      { name: 'White noise', damage: 9, inflicts: { shock: 3 }, area: 'square' },
      { name: 'Shielding', block: 5, helps: { block: 8 } },
      { name: 'Static', inflicts: { weaken: 4 }, area: 'square' },
      { name: 'Feedback loop', helps: { gains: { power: 1 } } },
    ],
  },
  {
    id: 'faulty-storage',
    name: 'Faulty Storage',
    role: 'melee',
    type: 'machine',
    health: 82,
    moves: [
      { name: 'Spin up', block: 10, gains: { power: 3 } },
      { name: 'Head crash', damage: 24 },
      { name: 'Bad sector', damage: 34, reach: 2 },
    ],
  },
  {
    id: 'dead-pixel',
    name: 'Dead Pixel',
    role: 'ranged',
    type: 'void',
    health: 55,
    moves: [
      { name: 'Ghosting', damage: 14, inflicts: { poison: 2 }, area: 'row' },
      { name: 'Blank out', block: 12 },
      { name: 'Corrupt', damage: 26, inflicts: { burn: 2 } },
    ],
  },
  {
    id: 'orbital-relay',
    name: 'Orbital Relay',
    role: 'ranged',
    type: 'artillery',
    health: 44,
    moves: [
      { name: 'Uplink', block: 8 },
      { name: 'Ping', damage: 16 },
      { name: 'Orbital strike', damage: 26, area: 'square' },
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
    move.misses,
    !move.misses && move.damage !== undefined && `${move.damage} damage`,
    move.block && `${move.block} block`,
    move.heal && `heals ${move.heal}`,
    ...describeStatuses(move.gains),
    ...describeStatuses(move.misses ? {} : move.inflicts).map((text) => `${text} on you`),
    move.helps?.block && `${move.helps.block} block for its team`,
    move.helps?.heal && `heals its team ${move.helps.heal}`,
    ...describeStatuses(move.helps?.gains).map((text) => `${text} for its team`),
  ].filter(Boolean);
  return effects.length > 0 ? `${move.name}: ${effects.join(', ')}` : move.name;
}
