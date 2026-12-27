import { ENEMIES, type Enemy, type EnemyId, type Move, type Rank } from '../fight/enemies.ts';
import { gearFor } from '../fight/enemyGear.ts';
import { BOSSES } from '../fight/enemyList/bosses.ts';
import { MINI_BOSSES } from '../fight/enemyList/miniBosses.ts';
import type { PropId } from '../fight/props.ts';
import { teamUp } from '../fight/roles.ts';
import type { ItemId } from '../items/items.ts';
import type { ClassId } from './classes.ts';
import { classById } from './classes.ts';

/** Every map is drawn on a sheet this size, whatever its layout. */
export const MAP_WIDTH = 400;
export const MAP_HEIGHT = 320;
export const ROOM_SIZE = 60;

export type Room = {
  x: number;
  y: number;
  enemies: EnemyId[];
  /** Other groups that can turn up here instead. */
  others?: EnemyId[][];
  /** Who comes in once they are all beaten. */
  guard?: Rank;
  /** A dead end that always holds an item and twice the parts. */
  treasure?: boolean;
};

export type Wire = {
  from: number;
  to: number;
  /** An SVG path, when the wire shouldn't be a plain line with one bend. */
  path?: string;
  /** Drawn on the map, but doesn't lead anywhere. */
  decoration?: boolean;
};

export type CircuitId = 'starter' | 'coolant' | 'garden' | 'dark';

export type Circuit = {
  id: CircuitId;
  name: string;
  intro: string;
  /** Room 0 is always the way in. */
  rooms: Room[];
  wires: Wire[];
  /** Items that can drop here. */
  loot: ItemId[];
  /** How rich its rooms are. The parts and materials they hold are multiplied by this. */
  richness: number;
  /**
   * What stands in its rooms. Each part of a room gets every one of `always`, one of `sometimes` and one
   * of `special`, which are only found here.
   */
  props: { always: PropId[]; sometimes: PropId[]; special: PropId[][] };
  /** Each step slides on until something is in the way. */
  slick?: boolean;
  /** Who joins the enemies in bigger rooms, in turn. */
  joining: EnemyId[];
  /** Rooms stay off the map until you clear one next to them. */
  hidden?: boolean;
  /** Shows the study chip in the middle of the map. */
  chip?: boolean;
};

const line = (...rooms: number[]): Wire[] =>
  rooms.slice(1).map((to, index) => ({ from: rooms[index], to }));

/** In the order they unlock. Beating a boss opens the next one. */
export const CIRCUITS: Circuit[] = [
  {
    id: 'starter',
    name: 'Starter Circuit',
    intro: 'One clean loop of six rooms.',
    props: {
      always: ['crate', 'fuel-cell'],
      sometimes: ['battery', 'repair-kit', 'data-chip'],
      special: [['tesla-coil'], ['amplifier']],
    },
    joining: ['patch-bot', 'packet-mortar', 'voltage-spike'],
    richness: 1,
    chip: true,
    rooms: [
      { x: 80, y: 60, enemies: ['sentry-node', 'voltage-spike'] },
      {
        x: 200, y: 60,
        enemies: ['packet-sniffer', 'packet-sniffer'],
        others: [
          ['blown-fuse', 'packet-sniffer'],
          ['watchdog', 'voltage-spike'],
          ['frame-skipper', 'voltage-spike'],
          ['tether-drone', 'packet-sniffer'],
        ],
      },
      {
        x: 320, y: 60, guard: 'mini',
        enemies: ['laser-drone', 'voltage-spike', 'voltage-spike'],
        others: [
          ['magnetron', 'blown-fuse'],
          ['watchdog', 'patch-bot'],
          ['power-leech', 'case-fan'],
          ['mine-layer', 'blown-fuse'],
        ],
      },
      {
        x: 320, y: 260,
        enemies: ['arc-welder', 'voltage-spike'],
        others: [
          ['magnetron', 'packet-sniffer'],
          ['blown-fuse', 'blown-fuse', 'voltage-spike'],
          ['mine-layer', 'frame-skipper'],
          ['tether-drone', 'watchdog', 'case-fan'],
        ],
      },
      {
        x: 200, y: 260,
        enemies: ['sentry-node', 'packet-sniffer'],
        others: [
          ['arc-welder', 'blown-fuse'],
          ['watchdog', 'laser-drone', 'patch-bot'],
          ['packet-mortar', 'watchdog'],
          ['power-leech', 'tether-drone'],
          ['frame-skipper', 'laser-drone', 'case-fan'],
        ],
      },
      { x: 80, y: 260, enemies: ['voltage-spike', 'blown-fuse'], others: [['packet-sniffer', 'case-fan']], guard: 'boss' },
    ],
    wires: [
      ...line(0, 1, 2),
      { from: 2, to: 3, path: 'M320 90v30l14 14v52l-14 14v30' },
      ...line(3, 4, 5),
      { from: 5, to: 0, path: 'M80 230v-30l-14-14v-52l14-14v-30', decoration: true },
    ],
    loot: [
      'fuse-saber', 'splitwire', 'live-wire', 'long-probe', 'volt-bow', 'ground-hammer', 'short-pin',
      'spark-pistol', 'visor-helm', 'scout-hood', 'coil-harness', 'grip-glove', 'knuckle-guard',
      'ground-boots', 'spring-boots', 'repair-drone', 'pulse-shield', 'wall-scanner', 'loot-finder',
      'snare-mine', 'shock-tile', 'buzz-flail', 'live-cable', 'spike-cuffs', 'spark-drone', 'tripwire',
      'lag-spike', 'interrupt-switch',
      'toggle-blade', 'turbo-katana', 'lightning-rod', 'bus-lance', 'ember-recurve', 'thermite-mallet',
      'rivet-hammer', 'cache-knife', 'rust-nail', 'pulse-repeater', 'ember-chain', 'wrecking-ball',
      'fiber-whip', 'jumper-cable', 'ground-rod',
    ],
  },
  {
    id: 'coolant',
    name: 'Coolant Circuit',
    intro: 'A spiral that winds inward. The floors are slick, so every step slides.',
    props: {
      always: ['crate', 'coolant-tank'],
      sometimes: ['battery', 'repair-kit', 'data-chip'],
      special: [['coolant-vat'], ['ice-pylon']],
    },
    joining: ['coolant-pump', 'frost-howitzer', 'cryo-nanite'],
    richness: 1.2,
    slick: true,
    rooms: [
      {
        x: 50, y: 50,
        enemies: ['cryo-nanite', 'cryo-nanite'],
        others: [
          ['coolant-spill'],
          ['live-conduit'],
          ['vat-carrier'],
          ['ice-auger'],
        ],
      },
      {
        x: 200, y: 50,
        enemies: ['heat-sink'],
        others: [
          ['thermal-exhaust'],
          ['coolant-spill', 'cryo-nanite'],
          ['relief-valve', 'cryo-nanite'],
          ['crane-magnet'],
        ],
      },
      { x: 350, y: 50, guard: 'mini', enemies: ['cryo-mainframe'] },
      {
        x: 350, y: 270,
        enemies: ['heat-sink', 'cryo-nanite'],
        others: [
          ['live-conduit', 'coolant-pump'],
          ['thermal-exhaust', 'cryo-nanite'],
          ['ice-auger', 'antifreeze-unit'],
          ['crane-magnet', 'vat-carrier'],
        ],
      },
      {
        x: 200, y: 270,
        enemies: ['cryo-nanite', 'cryo-nanite', 'cryo-nanite'],
        others: [
          ['coolant-spill', 'live-conduit'],
          ['live-conduit', 'thermal-exhaust'],
          ['relief-valve', 'crane-magnet'],
          ['ice-auger', 'cryo-nanite', 'antifreeze-unit'],
        ],
      },
      { x: 50, y: 270, guard: 'mini', enemies: ['cryo-mainframe', 'cryo-nanite'] },
      {
        x: 50, y: 160,
        enemies: ['heat-sink', 'heat-sink'],
        others: [
          ['thermal-exhaust', 'coolant-spill'],
          ['live-conduit', 'heat-sink', 'coolant-pump'],
          ['frost-howitzer', 'heat-sink'],
          ['vat-carrier', 'ice-auger'],
          ['relief-valve', 'coolant-spill', 'antifreeze-unit'],
        ],
      },
      { x: 200, y: 160, enemies: ['cryo-nanite', 'coolant-pump'], others: [['vat-carrier']], guard: 'boss' },
    ],
    wires: line(0, 1, 2, 3, 4, 5, 6, 7),
    loot: [
      'frost-flail', 'coolant-tank', 'ice-drone', 'trident-node', 'coil-crossbow', 'piston-maul',
      'twin-shards', 'rail-rifle', 'antenna-helm', 'fiber-cloak', 'wrist-coil', 'quiet-boots',
      'decoy-drone', 'wall-panel', 'foam-canister', 'ice-trap', 'skid-boots', 'mirror-visor',
      'mirror-shield', 'magnet-boots', 'task-scheduler',
      'cold-edge', 'icicle-pike', 'frost-string', 'cryo-sledge', 'frost-pick', 'cryo-blaster',
      'flare-gun', 'storm-ball', 'cold-cable', 'frost-rod',
    ],
  },
  {
    id: 'garden',
    name: 'Garden Circuit',
    intro: 'The path branches, and you choose which way to grow. Every branch leads to the boss.',
    props: {
      always: ['crate', 'spore-pod'],
      sometimes: ['battery', 'repair-kit', 'data-chip'],
      special: [['bio-reactor'], ['thorn-hedge']],
    },
    joining: ['spam-relay', 'spam-cannon', 'malware-pod'],
    richness: 1.4,
    rooms: [
      {
        x: 50, y: 160,
        enemies: ['wire-stripper', 'wire-stripper'],
        others: [
          ['wire-stripper', 'spam-relay'],
          ['pin-crusher'],
          ['rust-mite', 'rust-mite'],
          ['seed-launcher', 'wire-stripper'],
        ],
      },
      {
        x: 150, y: 50, guard: 'mini',
        enemies: ['malware-pod', 'malware-pod'],
        others: [
          ['malware-pod', 'spam-relay'],
          ['memory-dump'],
          ['grapple-vine', 'bot-herder'],
          ['rust-mite', 'seed-launcher'],
        ],
      },
      { x: 150, y: 160, guard: 'mini', enemies: ['corroded-server'] },
      {
        x: 150, y: 270, guard: 'mini',
        enemies: ['wire-stripper', 'malware-pod'],
        others: [
          ['pin-crusher', 'spam-relay'],
          ['memory-dump'],
          ['trojan-horse'],
          ['grapple-vine', 'rust-mite'],
        ],
      },
      {
        x: 250, y: 50,
        enemies: ['corroded-server', 'malware-pod'],
        others: [
          ['memory-dump', 'spam-relay'],
          ['spam-cannon', 'pin-crusher'],
          ['trojan-horse', 'bot-herder'],
          ['seed-launcher', 'grapple-vine'],
        ],
      },
      {
        x: 250, y: 160,
        enemies: ['wire-stripper', 'wire-stripper', 'malware-pod'],
        others: [
          ['wire-stripper', 'wire-stripper', 'spam-relay'],
          ['pin-crusher', 'wire-stripper'],
          ['trojan-horse', 'rust-mite'],
          ['rust-mite', 'rust-mite', 'bot-herder'],
        ],
      },
      { x: 250, y: 270, enemies: ['corroded-server', 'wire-stripper'] },
      { x: 350, y: 160, enemies: ['wire-stripper', 'malware-pod'], others: [['rust-mite', 'spam-relay']], guard: 'boss' },
    ],
    wires: [...line(0, 1, 4, 7), ...line(0, 2, 5, 7), ...line(0, 3, 6, 7)],
    loot: [
      'thorn-whip', 'bark-plate', 'seed-trap', 'relay-bow', 'breaker', 'solder-knife', 'bubble-field',
      'thorn-mail', 'root-staff', 'heat-scanner', 'magnet-flail', 'relay-glove',
      'rust-cutter', 'acid-lance', 'spore-bow', 'twin-limb', 'rust-anchor', 'venom-pin', 'acid-sprayer',
      'toxic-censer', 'acid-lash', 'spore-crook', 'root-wand',
    ],
  },
  {
    id: 'dark',
    name: 'Dark Circuit',
    intro: 'Rooms stay hidden until you clear the one next to them. Dead ends hold extra loot.',
    props: {
      always: ['crate', 'void-cell'],
      sometimes: ['battery', 'repair-kit', 'data-chip'],
      special: [['gravity-well'], ['phase-gate', 'phase-gate']],
    },
    joining: ['signal-jammer', 'orbital-relay', 'ghost-process'],
    richness: 1.6,
    hidden: true,
    rooms: [
      {
        x: 50, y: 270,
        enemies: ['ghost-process', 'ghost-process'],
        others: [
          ['ghost-process', 'signal-jammer'],
          ['dead-pixel'],
          ['rift-stalker'],
          ['ghost-process', 'echo-beacon'],
        ],
      },
      {
        x: 50, y: 160,
        enemies: ['stealth-turret'],
        others: [
          ['faulty-storage'],
          ['ghost-process', 'dead-pixel'],
          ['void-miner', 'ghost-process'],
          ['tractor-beam'],
        ],
      },
      { x: 50, y: 50, enemies: ['sleeper-daemon', 'ghost-process'], treasure: true },
      {
        x: 150, y: 160, guard: 'mini',
        enemies: ['sleeper-daemon', 'ghost-process'],
        others: [
          ['dead-pixel', 'signal-jammer'],
          ['blackout-unit', 'echo-beacon'],
          ['rift-stalker', 'tractor-beam'],
        ],
      },
      { x: 150, y: 270, enemies: ['faulty-storage'], treasure: true },
      {
        x: 250, y: 160,
        enemies: ['stealth-turret', 'ghost-process'],
        others: [
          ['dead-pixel', 'dead-pixel'],
          ['stealth-turret', 'signal-jammer'],
          ['orbital-relay', 'dead-pixel'],
          ['void-miner', 'rift-stalker'],
          ['blackout-unit', 'ghost-process', 'echo-beacon'],
        ],
      },
      {
        x: 250, y: 50,
        enemies: ['sleeper-daemon', 'sleeper-daemon'],
        others: [
          ['dead-pixel', 'sleeper-daemon'],
          ['stealth-turret', 'signal-jammer'],
          ['blackout-unit', 'tractor-beam'],
          ['void-miner', 'sleeper-daemon'],
        ],
      },
      { x: 250, y: 270, guard: 'mini', enemies: ['ghost-process', 'ghost-process', 'ghost-process'], treasure: true },
      { x: 350, y: 50, enemies: ['ghost-process', 'echo-beacon'], others: [['dead-pixel']], guard: 'boss' },
    ],
    wires: [...line(0, 1, 3, 5, 6, 8), ...line(1, 2), ...line(3, 4), ...line(5, 7)],
    loot: [
      'lantern-staff', 'shadow-boots', 'echo-scanner', 'capacitor-cannon', 'key-reader', 'static-crown',
      'battery-vest', 'beacon-staff', 'data-lash',
      'null-edge', 'core-sampler', 'latency-bow', 'gavel', 'phantom-edge', 'packet-launcher',
      'echo-chain', 'tail-recursion', 'eclipse-staff',
    ],
  },
];

export function circuitById(id: CircuitId): Circuit {
  return CIRCUITS.find((circuit) => circuit.id === id)!;
}

/** Rooms that can be opened next: the way in, then anything a cleared room leads to. */
export function openableRooms(circuit: Circuit, cleared: number[]): number[] {
  if (cleared.length === 0) return [0];
  const reached = circuit.wires
    .filter((wire) => !wire.decoration && cleared.includes(wire.from))
    .map((wire) => wire.to);
  return [...new Set(reached)].filter((room) => !cleared.includes(room)).sort((a, b) => a - b);
}

/** Rooms shown on the map. */
export function visibleRooms(circuit: Circuit, cleared: number[]): number[] {
  if (!circuit.hidden) return circuit.rooms.map((_, index) => index);
  return [...cleared, ...openableRooms(circuit, cleared)];
}

export function wirePath(circuit: Circuit, wire: Wire): string {
  if (wire.path) return wire.path;
  const a = circuit.rooms[wire.from];
  const b = circuit.rooms[wire.to];
  const half = ROOM_SIZE / 2;
  const right = Math.sign(b.x - a.x);
  const down = Math.sign(b.y - a.y);
  if (down === 0) return `M${a.x + right * half} ${a.y}H${b.x - right * half}`;
  if (right === 0) return `M${a.x} ${a.y + down * half}V${b.y - down * half}`;
  // Leave through the side, run diagonally at the end, and enter from above or below.
  const turn = 14;
  return `M${a.x + right * half} ${a.y}H${b.x - right * turn}L${b.x} ${a.y + down * turn}V${b.y - down * half}`;
}

export type Visit = { room: number; classId: ClassId; seed: number };

/** The enemies in a room on this visit. The seed belongs to the visit, so a retry meets the same ones. */
export function guards({ rooms, joining }: Circuit, { room, classId, seed }: Visit): EnemyId[] {
  const { enemies, others = [] } = rooms[room];
  const groups = [enemies, ...others];
  const group = groups[seed % groups.length];
  const { extraEnemies } = classById(classId);
  if (extraEnemies < 0) return group.slice(0, Math.max(1, group.length + extraEnemies));
  // One of each is enough before anyone comes twice.
  const fresh = joining.filter((id) => !group.includes(id));
  const pool = [...fresh, ...joining.filter((id) => group.includes(id))];
  const joined = Array.from({ length: extraEnemies }, (_, index) => pool[(seed + index) % pool.length]);
  return teamUp([...group, ...joined].map((id) => ENEMIES[id])).map(({ id }) => id);
}

/** The boss or mini-boss that comes in after them, if the room has one. */
export function lastGuard({ id, rooms }: Circuit, { room, seed }: Visit): Enemy | undefined {
  const { guard, others = [] } = rooms[room];
  if (!guard) return undefined;
  const all = (guard === 'boss' ? BOSSES : MINI_BOSSES)[id];
  // Every group can come with every boss.
  return all[Math.floor(seed / (1 + others.length)) % all.length];
}

const HEALTH_PER_LAP = 0.15;
const DAMAGE_PER_LAP = 0.1;

function gearOf({ role }: Enemy, seed: number): string {
  const gear = gearFor(role);
  return gear[seed % gear.length].id;
}

/** Makes an enemy easier or harder by the session's class and earlier laps. */
function strengthener(laps: number, classId: ClassId) {
  const { health, damage } = classById(classId);
  const healthBy = health * (1 + laps * HEALTH_PER_LAP);
  const damageBy = damage * (1 + laps * DAMAGE_PER_LAP);
  const stronger = (move: Move) => (move.damage ? { ...move, damage: Math.round(move.damage * damageBy) } : move);
  return (enemy: Enemy): Enemy => ({
    ...enemy,
    health: Math.round(enemy.health * healthBy),
    moves: enemy.moves.map(stronger),
    rage: enemy.rage?.map(stronger),
  });
}

/** The enemies behind a door. */
export function enemiesFor(circuit: Circuit, laps: number, visit: Visit): Enemy[] {
  const { room, classId, seed } = visit;
  const { gear } = classById(classId);
  const strengthen = strengthener(laps, classId);
  // The very first room is for learning, so nobody there carries anything extra.
  const geared = circuit === CIRCUITS[0] && room === 0 && laps === 0 ? 0 : gear;

  return guards(circuit, visit).map((id, index) => {
    const enemy = ENEMIES[id];
    return {
      ...strengthen(enemy),
      gear: index < geared ? gearOf(enemy, seed + index * 5) : undefined,
    };
  });
}

export function bossFor(circuit: Circuit, laps: number, visit: Visit): Enemy | undefined {
  const boss = lastGuard(circuit, visit);
  return boss && strengthener(laps, visit.classId)(boss);
}

const HELPER_HEALTH = 0.5;

/** The enemies its boss can call in, with half their usual health. */
export function helpersFor(circuit: Circuit, laps: number, visit: Visit): Enemy[] {
  const { moves = [], rage = [] } = lastGuard(circuit, visit) ?? {};
  const ids = new Set([...moves, ...rage].flatMap(({ summons }) => summons ?? []));
  return [...ids]
    .map((id) => strengthener(laps, visit.classId)(ENEMIES[id]))
    .map((enemy) => ({ ...enemy, health: Math.round(enemy.health * HELPER_HEALTH) }));
}
