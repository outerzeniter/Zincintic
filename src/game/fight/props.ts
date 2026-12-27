// Things that stand in a room. Each is plain data, and its picture is in src/art/props.ts under the
// same id. To add one, add it here, draw it, and put its id in a Circuit's props in circuits.ts.

import { isSame, type Size, type Tile, tilesOf } from './board.ts';
import type { Effect } from './effects.ts';
import type { Random } from './fight.ts';
import type { Statuses, StatusId } from './statuses.ts';

export type PropId =
  | 'crate' | 'battery' | 'repair-kit' | 'data-chip'
  | 'fuel-cell' | 'coolant-tank' | 'spore-pod' | 'void-cell'
  | 'tesla-coil' | 'amplifier' | 'coolant-vat' | 'ice-pylon'
  | 'bio-reactor' | 'thorn-hedge' | 'gravity-well' | 'phase-gate';

export type Prop = {
  id: PropId;
  name: string;
  text: string;
  /** Nobody can stand on a solid prop. The others are picked up by stepping on them. */
  solid?: boolean;
  /** Halves this many hits on whoever stands right behind it, then breaks. */
  hits?: number;
  /** Blows up when it is shot or hit. Reaches everyone within one tile, or its whole row and column. */
  blast?: { damage: number; statuses: Statuses; lines?: boolean };
  /** How many tiles away `near` and `pulse` reach. 1 if left out. */
  reach?: number;
  /** What it does to everyone close to it, for as long as they stay there. */
  near?: {
    /** Statuses they have while they are there. */
    grants?: Statuses;
    /** What new statuses are multiplied by. Halves are rounded up. */
    changes?: Partial<Record<StatusId, number>>;
    /** Extra damage from every hit on someone who is chilled. */
    brittle?: number;
  };
  /** What it does to everyone close to it after the enemies acted. */
  pulse?: {
    damage?: number;
    heal?: number;
    statuses?: Statuses;
    /** Drags them this many tiles closer. */
    pulls?: number;
    /** Damage to whoever ends up right next to it. */
    crush?: number;
  };
  /** A few words shown on whoever is close to it. */
  label?: string;
  /** Stepping on it takes you to the other one. It stays where it is. */
  gate?: boolean;
  /** What picking it up does. */
  gives?: Effect[];
};

export const PROPS: Prop[] = [
  {
    id: 'crate',
    name: 'Server crate',
    text: 'Stand right behind it and hits on you are halved. It breaks after 2.',
    solid: true,
    hits: 2,
  },
  { id: 'battery', name: 'Battery', text: 'Step on it for 1 more charge.', gives: [{ type: 'charge', amount: 1 }] },
  { id: 'repair-kit', name: 'Repair kit', text: 'Step on it to heal 5.', gives: [{ type: 'heal', amount: 5 }] },
  { id: 'data-chip', name: 'Data chip', text: 'Step on it to draw 2 cards.', gives: [{ type: 'draw', amount: 2 }] },
  tank('fuel-cell', 'Fuel cell', 'burn 2', { burn: 2 }),
  tank('coolant-tank', 'Coolant tank', 'chill 3', { chill: 3 }),
  tank('spore-pod', 'Spore pod', 'poison 2', { poison: 2 }),
  tank('void-cell', 'Void cell', 'shock 3', { shock: 3 }),
  // Starter Circuit
  {
    id: 'tesla-coil',
    name: 'Tesla coil',
    text: 'After the enemies act, it zaps everyone within 1 tile: 4 damage and shock 2. Lure them in.',
    solid: true,
    pulse: { damage: 4, statuses: { shock: 2 } },
    label: 'Zapped each turn',
  },
  {
    id: 'amplifier',
    name: 'Amplifier',
    text: 'Everyone within 1 tile hits for 3 more damage. Get there before they do.',
    solid: true,
    near: { grants: { power: 3 } },
    label: '+3 damage',
  },
  // Coolant Circuit
  {
    id: 'coolant-vat',
    name: 'Coolant vat',
    text: 'Within 1 tile, chill counts double and burn only half. Hits on anyone chilled there deal 4 more damage.',
    solid: true,
    near: { changes: { chill: 2, burn: 0.5 }, brittle: 4 },
    label: 'Chill × 2, burn × ½',
  },
  {
    id: 'ice-pylon',
    name: 'Ice pylon',
    text: 'Shatters when shot or hit: 9 damage and chill 4 to everyone in its row and column, you too.',
    solid: true,
    blast: { damage: 9, statuses: { chill: 4 }, lines: true },
  },
  // Garden Circuit
  {
    id: 'bio-reactor',
    name: 'Bio-reactor',
    text: 'After the enemies act, everyone within 1 tile heals 4. That goes for them too.',
    solid: true,
    pulse: { heal: 4 },
    label: 'Heals 4 each turn',
  },
  {
    id: 'thorn-hedge',
    name: 'Thorn hedge',
    text: 'Everyone within 1 tile has 3 more thorns: whoever attacks them takes 3 damage.',
    solid: true,
    near: { grants: { thorns: 3 } },
    label: '+3 thorns',
  },
  // Dark Circuit
  {
    id: 'gravity-well',
    name: 'Gravity well',
    text: 'After the enemies act, it drags everyone within 3 tiles 1 tile closer. Whoever is right next to it takes 5 damage.',
    solid: true,
    reach: 3,
    pulse: { pulls: 1, crush: 5 },
    label: 'Dragged each turn',
  },
  {
    id: 'phase-gate',
    name: 'Phase gate',
    text: 'Step on it and you come out of the other gate. Only you can use them.',
    gate: true,
  },
];

function tank(id: PropId, name: string, leaves: string, statuses: Statuses): Prop {
  const damage = 10;
  return {
    id,
    name,
    text: `Blows up when shot or hit: ${damage} damage and ${leaves} to everyone within 1 tile, you too.`,
    solid: true,
    blast: { damage, statuses },
  };
}

export const propById = (id: PropId) => PROPS.find((prop) => prop.id === id)!;

export type PlacedProp = {
  id: PropId;
  tile: Tile;
  hitsLeft: number;
  /** The enemy and the move that left it here, if it wasn't here from the start. */
  droppedBy?: string;
};

/**
 * Puts each prop on a random free tile. Solid ones stay out of the front row, so you can always move,
 * and only what blows up can stand against the back wall, where you couldn't use the rest.
 */
export function placeProps(size: Size, ids: PropId[], taken: Tile[], random: Random): PlacedProp[] {
  const placed: PlacedProp[] = [];
  for (const id of ids) {
    const { hits = 1, solid, blast } = propById(id);
    const free = tilesOf(size).filter(
      (tile) =>
        (!solid || tile.row < size.rows - 1) &&
        (blast || tile.row > 0) &&
        ![...taken, ...placed.map((prop) => prop.tile)].some((other) => isSame(other, tile)),
    );
    if (free.length === 0) continue;
    placed.push({ id, tile: free[Math.floor(random() * free.length)], hitsLeft: hits });
  }
  return placed;
}
