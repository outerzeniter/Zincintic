// Things that stand in a room. Each is plain data, and its picture is in src/art/props.ts under the
// same id. To add one, add it here, draw it, and put its id in a Circuit's props in circuits.ts.

import { isSame, type Size, type Tile, tilesOf } from './board.ts';
import { charge, draw, type Effect, heal } from './effects.ts';
import type { Random } from './fight.ts';
import type { Statuses } from './statuses.ts';

export type PropId =
  | 'crate' | 'battery' | 'repair-kit' | 'data-chip'
  | 'fuel-cell' | 'coolant-tank' | 'spore-pod' | 'void-cell';

export type Prop = {
  id: PropId;
  name: string;
  text: string;
  /** Nobody can stand on a solid prop. The others are picked up by stepping on them. */
  solid?: boolean;
  /** Halves this many hits on whoever stands right behind it, then breaks. */
  hits?: number;
  /** Blows up when it is shot or hit, and reaches everyone within one tile. */
  blast?: { damage: number; statuses: Statuses };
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
  { id: 'battery', name: 'Battery', text: 'Step on it for 1 more charge.', gives: [charge(1)] },
  { id: 'repair-kit', name: 'Repair kit', text: 'Step on it to heal 5.', gives: [heal(5)] },
  { id: 'data-chip', name: 'Data chip', text: 'Step on it to draw 2 cards.', gives: [draw(2)] },
  tank('fuel-cell', 'Fuel cell', 'burn 2', { burn: 2 }),
  tank('coolant-tank', 'Coolant tank', 'chill 3', { chill: 3 }),
  tank('spore-pod', 'Spore pod', 'poison 2', { poison: 2 }),
  tank('void-cell', 'Void cell', 'shock 3', { shock: 3 }),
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

export type PlacedProp = { id: PropId; tile: Tile; hitsLeft: number };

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
