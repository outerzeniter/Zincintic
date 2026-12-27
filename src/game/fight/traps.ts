// The traps you put down. Trap cards don't hit anyone when you play them: they leave a trap on a tile,
// and it goes off once an enemy is close to it. Which cards do that is in items.ts, and the pictures are
// in src/art/traps.ts.

import type { Card, ItemId } from '../items/items.ts';
import { afflictEnemy, takeHit } from './actions.ts';
import { canSee, distance, isSame, type Tile, tilesOf } from './board.ts';
import { type Effect, isOnEnemy } from './effects.ts';
import type { Fight, Opponent } from './fight.ts';
import { enemyAt } from './positions.ts';
import { hitDamage } from './statuses.ts';
import { statusesAt } from './zones.ts';

export type Trap = {
  tile: Tile;
  /** The card and the item it came from. */
  name: string;
  item: ItemId;
  effects: Effect[];
  reach: number;
};

/** How far from you a trap can go. */
const THROW = 3;

/** Reaches the tiles around it. A card that hits everyone makes a bigger one. */
export const trapReach = ({ effects }: Pick<Card, 'effects'>) => (effects.some(({ all }) => all) ? 2 : 1);

/** What a card leaves on the floor, and what it does for you right away. */
export const trapEffects = ({ effects }: Card) => effects.filter(isOnEnemy);
export const ownEffects = ({ effects }: Card) => effects.filter((effect) => !isOnEnemy(effect));

/** Where a trap can go: a free tile that you can see and reach. */
export const trapTiles = (fight: Fight): Tile[] =>
  tilesOf(fight.size).filter(
    (tile) =>
      !isSame(tile, fight.tile) && distance(tile, fight.tile) <= THROW && canSee(fight, tile) && enemyAt(fight, tile) < 0
      && ![...fight.props, ...fight.traps].some((other) => isSame(other.tile, tile)),
  );

/** Puts a trap down. When the room has as many as it can hold, the oldest one goes. */
export function placeTrap(fight: Fight, card: Card, tile: Tile, times: number): Fight {
  const effects = Array.from({ length: times }, () => trapEffects(card)).flat();
  const trap: Trap = { tile, name: card.name, item: card.item!, effects, reach: trapReach(card) };
  return { ...fight, traps: [...fight.traps, trap].slice(-fight.mostDrops) };
}

const isNear = (trap: Trap, { health, tile }: Opponent) => health > 0 && distance(trap.tile, tile) <= trap.reach;

/** The trap that goes off next, if an enemy is close enough to one. */
export const readyTrap = ({ traps, opponents }: Fight): Trap | undefined =>
  traps.find((trap) => opponents.some((opponent) => isNear(trap, opponent)));

/** Hits every enemy in reach, and is gone after that. It never hurts you. */
export function spring(fight: Fight, trap: Trap): Fight {
  const mine = statusesAt(fight, fight);
  const hit = (opponent: Opponent, { type, amount, times = 1, pierce }: Effect): Opponent => {
    if (opponent.health === 0) return opponent;
    if (type !== 'damage') return afflictEnemy(fight, opponent, { [type]: amount });
    let struck = opponent;
    for (let i = 0; i < times; i++) {
      struck = takeHit(struck, hitDamage(amount, mine, statusesAt(fight, opponent)), pierce);
    }
    return struck;
  };
  return {
    ...fight,
    traps: fight.traps.filter((other) => other !== trap),
    opponents: fight.opponents.map((opponent) => (isNear(trap, opponent) ? trap.effects.reduce(hit, opponent) : opponent)),
  };
}
