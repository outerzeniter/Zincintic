// Who an attack can get to from where you stand.

import type { Card } from '../items/items.ts';
import { canSee, distance, type Tile } from './board.ts';
import { isOnEnemy, type Reach } from './effects.ts';
import type { Fight, Opponent } from './fight.ts';
import { propById } from './props.ts';

/** How many tiles away melee weapons get. Ranged ones go as far as you can see. */
export const REACH_TILES: Record<Exclude<Reach, 'far'>, number> = { close: 1, long: 2 };

/** Half as wide as a prop that stands in the way of a shot, in tiles. A line may just touch its corner. */
const HALF_PROP = 0.45;

/** Whether nothing solid stands on the straight line between two tiles. */
export const isLineClear = ({ props }: Pick<Fight, 'props'>, from: Tile, to: Tile): boolean =>
  !props.some(({ id, tile }) => propById(id).solid && isCrossed(tile, from, to));

function isCrossed(tile: Tile, from: Tile, to: Tile): boolean {
  let enters = 0;
  let leaves = 1;
  for (const side of ['column', 'row'] as const) {
    const start = from[side] - tile[side];
    const length = to[side] - from[side];
    if (length === 0) {
      if (Math.abs(start) >= HALF_PROP) return false;
      continue;
    }
    const [a, b] = [(-HALF_PROP - start) / length, (HALF_PROP - start) / length];
    enters = Math.max(enters, Math.min(a, b));
    leaves = Math.min(leaves, Math.max(a, b));
  }
  return enters < leaves;
}

/** Why you can't hit an enemy with something that has this reach, or undefined when you can. */
export function whyNotHit(fight: Fight, reach: Reach | undefined, { tile }: Pick<Opponent, 'tile'>): 'fog' | 'far' | 'blocked' | undefined {
  if (!canSee(fight, tile)) return 'fog';
  if (reach === 'far') return isLineClear(fight, fight.tile, tile) ? undefined : 'blocked';
  return reach && distance(fight.tile, tile) > REACH_TILES[reach] ? 'far' : undefined;
}

export const canHit = (fight: Fight, reach: Reach | undefined, opponent: Opponent) =>
  opponent.health > 0 && whyNotHit(fight, reach, opponent) === undefined;

/** Whether a card is no use without an enemy to hit. */
export const needsEnemy = ({ effects, reach }: Card) =>
  reach ? effects.some(isOnEnemy) : effects.every(isOnEnemy);

/** The enemy a card goes for: your target if it can get there, otherwise the nearest one it can. */
export function aimOf(fight: Fight, { reach }: Card): number | undefined {
  const { opponents, target } = fight;
  if (canHit(fight, reach, opponents[target])) return target;
  const away = (index: number) => distance(fight.tile, opponents[index].tile);
  return opponents
    .map((_, index) => index)
    .filter((index) => canHit(fight, reach, opponents[index]))
    .sort((a, b) => away(a) - away(b))[0];
}
