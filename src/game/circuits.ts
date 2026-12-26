import type { ClassId } from './classes.ts';
import { classById } from './classes.ts';
import { ENEMY_GEAR } from './enemyGear.ts';
import { ENEMIES, type Enemy, type EnemyId } from './enemies.ts';
import type { ItemId } from './items.ts';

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
  boss?: boolean;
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
  /** You can slip out of an enemy's aim by stepping to the other side. */
  slick?: boolean;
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
    chip: true,
    rooms: [
      { x: 80, y: 60, enemies: ['sentry', 'spark-bug'] },
      {
        x: 200, y: 60,
        enemies: ['wire-rat', 'wire-rat'],
        others: [['fuse-imp', 'wire-rat'], ['scrap-hound', 'spark-bug']],
      },
      {
        x: 320, y: 60,
        enemies: ['patrol-drone', 'spark-bug', 'spark-bug'],
        others: [['mag-crab', 'fuse-imp'], ['scrap-hound', 'wire-rat']],
      },
      {
        x: 320, y: 260,
        enemies: ['welder', 'spark-bug'],
        others: [['mag-crab', 'wire-rat'], ['fuse-imp', 'fuse-imp', 'spark-bug']],
      },
      {
        x: 200, y: 260,
        enemies: ['sentry', 'wire-rat'],
        others: [['welder', 'fuse-imp'], ['scrap-hound', 'patrol-drone']],
      },
      { x: 80, y: 260, enemies: ['gatekeeper'], boss: true },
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
    ],
  },
  {
    id: 'coolant',
    name: 'Coolant Circuit',
    intro: 'A spiral that winds inward. The floors are slick, so where you stand matters.',
    slick: true,
    rooms: [
      {
        x: 50, y: 50,
        enemies: ['frost-mite', 'frost-mite'],
        others: [['slush-slime'], ['pipe-eel']],
      },
      {
        x: 200, y: 50,
        enemies: ['coolant-leech'],
        others: [['steam-wraith'], ['slush-slime', 'frost-mite']],
      },
      { x: 350, y: 50, enemies: ['cryo-golem'] },
      {
        x: 350, y: 270,
        enemies: ['coolant-leech', 'frost-mite'],
        others: [['pipe-eel', 'frost-mite'], ['steam-wraith', 'frost-mite']],
      },
      {
        x: 200, y: 270,
        enemies: ['frost-mite', 'frost-mite', 'frost-mite'],
        others: [['slush-slime', 'pipe-eel'], ['pipe-eel', 'steam-wraith']],
      },
      { x: 50, y: 270, enemies: ['cryo-golem', 'frost-mite'] },
      {
        x: 50, y: 160,
        enemies: ['coolant-leech', 'coolant-leech'],
        others: [['steam-wraith', 'slush-slime'], ['pipe-eel', 'coolant-leech']],
      },
      { x: 200, y: 160, enemies: ['absolute-zero'], boss: true },
    ],
    wires: line(0, 1, 2, 3, 4, 5, 6, 7),
    loot: [
      'frost-flail', 'coolant-tank', 'ice-drone', 'trident-node', 'coil-crossbow', 'piston-maul',
      'twin-shards', 'rail-rifle', 'antenna-helm', 'fiber-cloak', 'wrist-coil', 'quiet-boots',
      'decoy-drone', 'wall-panel', 'foam-canister', 'ice-trap', 'skid-boots', 'mirror-visor',
      'mirror-shield', 'magnet-boots',
    ],
  },
  {
    id: 'garden',
    name: 'Garden Circuit',
    intro: 'The path branches, and you choose which way to grow. Every branch leads to the boss.',
    rooms: [
      {
        x: 50, y: 160,
        enemies: ['vine-crawler', 'vine-crawler'],
        others: [['pollen-moth', 'vine-crawler'], ['thorn-beetle']],
      },
      {
        x: 150, y: 50,
        enemies: ['spore-pod', 'spore-pod'],
        others: [['pollen-moth', 'pollen-moth'], ['compost-heap']],
      },
      { x: 150, y: 160, enemies: ['moss-hulk'] },
      {
        x: 150, y: 270,
        enemies: ['vine-crawler', 'spore-pod'],
        others: [['thorn-beetle', 'pollen-moth'], ['compost-heap']],
      },
      {
        x: 250, y: 50,
        enemies: ['moss-hulk', 'spore-pod'],
        others: [['compost-heap', 'pollen-moth']],
      },
      {
        x: 250, y: 160,
        enemies: ['vine-crawler', 'vine-crawler', 'spore-pod'],
        others: [['pollen-moth', 'pollen-moth', 'vine-crawler'], ['thorn-beetle', 'vine-crawler']],
      },
      { x: 250, y: 270, enemies: ['moss-hulk', 'vine-crawler'] },
      { x: 350, y: 160, enemies: ['root-process'], boss: true },
    ],
    wires: [...line(0, 1, 4, 7), ...line(0, 2, 5, 7), ...line(0, 3, 6, 7)],
    loot: [
      'thorn-whip', 'bark-plate', 'seed-trap', 'relay-bow', 'breaker', 'solder-knife', 'bubble-field',
      'thorn-mail', 'root-staff', 'heat-scanner', 'magnet-flail', 'relay-glove',
    ],
  },
  {
    id: 'dark',
    name: 'Dark Circuit',
    intro: 'Rooms stay hidden until you clear the one next to them. Dead ends hold extra loot.',
    hidden: true,
    rooms: [
      {
        x: 50, y: 270,
        enemies: ['shade', 'shade'],
        others: [['static-bat', 'shade'], ['dead-pixel']],
      },
      {
        x: 50, y: 160,
        enemies: ['dim-turret'],
        others: [['false-chest'], ['static-bat', 'static-bat']],
      },
      { x: 50, y: 50, enemies: ['lurker', 'shade'], treasure: true },
      {
        x: 150, y: 160,
        enemies: ['lurker', 'shade'],
        others: [['dead-pixel', 'static-bat']],
      },
      { x: 150, y: 270, enemies: ['false-chest'], treasure: true },
      {
        x: 250, y: 160,
        enemies: ['dim-turret', 'shade'],
        others: [['dead-pixel', 'dead-pixel'], ['dim-turret', 'static-bat']],
      },
      {
        x: 250, y: 50,
        enemies: ['lurker', 'lurker'],
        others: [['dead-pixel', 'lurker'], ['dim-turret', 'static-bat']],
      },
      { x: 250, y: 270, enemies: ['shade', 'shade', 'shade'], treasure: true },
      { x: 350, y: 50, enemies: ['null'], boss: true },
    ],
    wires: [...line(0, 1, 3, 5, 6, 8), ...line(1, 2), ...line(3, 4), ...line(5, 7)],
    loot: [
      'lantern-staff', 'shadow-boots', 'echo-scanner', 'capacitor-cannon', 'key-reader', 'static-crown',
      'battery-vest', 'beacon-staff', 'data-lash',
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

/** The enemies in a room on this visit. The seed belongs to the visit, so a retry meets the same ones. */
export function guards({ enemies, others = [] }: Room, seed: number): EnemyId[] {
  const groups = [enemies, ...others];
  return groups[seed % groups.length];
}

const HEALTH_PER_LAP = 0.15;
const DAMAGE_PER_LAP = 0.1;

export type Visit = { room: number; classId: ClassId; laps: number; seed: number };

/** The enemies behind a door, made easier or harder by the session's class and earlier laps. */
export function enemiesFor(circuit: Circuit, { room, classId, laps, seed }: Visit): Enemy[] {
  const { health, damage, gear } = classById(classId);
  const { boss } = circuit.rooms[room];
  const enemies = guards(circuit.rooms[room], seed);
  // A Spark opens a small room, with one enemy fewer.
  const present = classId === 'spark' && !boss && enemies.length > 1 ? enemies.slice(0, -1) : enemies;
  const healthBy = health * (1 + laps * HEALTH_PER_LAP);
  const damageBy = damage * (1 + laps * DAMAGE_PER_LAP);
  // The very first room is for learning, so nobody there carries anything extra.
  const geared = circuit === CIRCUITS[0] && room === 0 && laps === 0 ? 0 : gear;

  return present.map((id, index) => {
    const enemy = ENEMIES[id];
    return {
      ...enemy,
      gear: index < geared ? ENEMY_GEAR[(seed + index * 5) % ENEMY_GEAR.length].id : undefined,
      health: Math.round(enemy.health * healthBy),
      moves: enemy.moves.map((move) =>
        move.damage ? { ...move, damage: Math.round(move.damage * damageBy) } : move,
      ),
    };
  });
}
