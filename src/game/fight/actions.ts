// The basic things effects are made of. Each takes a fight and returns the changed one.

import type { Card } from '../items/items.ts';
import { canSee, distance } from './board.ts';
import type { Effect, Reach } from './effects.ts';
import { changedByType } from './enemyTypes.ts';
import type { Fight, Opponent, Random } from './fight.ts';
import { blockGained, damageBack, hitDamage, type Statuses, type StatusId } from './statuses.ts';
import { mixStatuses } from './synthesis.ts';
import { changedAt, statusesAt } from './zones.ts';

type Body = { health: number; block: number };
type Affected = Body & { statuses: Statuses; reactions: string[] };

/** Block goes first, then health. */
export function takeHit<T extends Body>(body: T, damage: number, pierce = false): T {
  const absorbed = pierce ? 0 : Math.min(body.block, damage);
  return {
    ...body,
    health: Math.max(0, body.health - (damage - absorbed)),
    block: body.block - absorbed,
  };
}

/** Changes the target, or every enemy still standing. Whoever is in the fog can't be reached. */
function changeEnemies(fight: Fight, all: boolean | undefined, change: (o: Opponent) => Opponent): Fight {
  return {
    ...fight,
    opponents: fight.opponents.map((opponent, index) =>
      opponent.health > 0 && (all || index === fight.target) && canSee(fight, opponent.tile) ? change(opponent) : opponent,
    ),
  };
}

/** How many tiles away counts as far. */
export const FAR = 3;
const REACH_BONUS = 1.25;

export function isInReach(fight: Fight, reach: Reach | undefined, { tile }: Opponent): boolean {
  if (!reach) return false;
  const tiles = distance(fight.tile, tile);
  return reach === 'close' ? tiles <= 1 : tiles >= FAR;
}

/** A weapon hits a quarter harder from the distance it is made for. */
export const withReach = (fight: Fight, { amount, reach }: Effect, opponent: Opponent) =>
  isInReach(fight, reach, opponent) ? Math.ceil(amount * REACH_BONUS) : amount;

/** The card with the damage it does to the target from where you stand. */
export const cardAt = (fight: Fight, card: Card): Card => ({
  ...card,
  effects: card.effects.map((effect) =>
    effect.type === 'damage'
      ? { ...effect, amount: withReach(fight, { ...effect, reach: card.reach }, fight.opponents[fight.target]) }
      : effect,
  ),
});

export function hitEnemies(fight: Fight, effect: Effect): Fight {
  const { all, times = 1, pierce } = effect;
  const mine = statusesAt(fight, fight);
  let back = 0;
  const hit = changeEnemies(fight, all, (opponent) => {
    const theirs = statusesAt(fight, opponent);
    back += damageBack(theirs);
    const amount = withReach(fight, effect, opponent);
    let struck = opponent;
    for (let i = 0; i < times; i++) {
      struck = takeHit(struck, hitDamage(amount, mine, theirs), pierce);
    }
    return struck;
  });
  return back > 0 ? takeHit(hit, back) : hit;
}

/** Puts statuses on someone. Two that react with each other turn into something else. */
export function afflict<T extends Affected>(body: T, added: Statuses): T {
  const { statuses, damage, reactions } = mixStatuses(body.statuses, added);
  return {
    ...body,
    statuses,
    health: Math.max(0, body.health - damage),
    reactions: [...body.reactions, ...reactions],
  };
}

/** Puts statuses on you, changed by what you stand close to. */
export const afflictYou = (fight: Fight, added: Statuses): Fight =>
  afflict(fight, changedAt(fight, fight.tile, added));

/** Puts statuses on an enemy, changed by its type and what it stands close to. */
export const afflictEnemy = (fight: Fight, opponent: Opponent, added: Statuses): Opponent =>
  afflict(opponent, changedAt(fight, opponent.tile, changedByType(opponent.enemy.type, added)));

export function putStatus(
  fight: Fight,
  id: StatusId,
  amount: number,
  goesOn: 'enemy' | 'you',
  all?: boolean,
): Fight {
  if (goesOn === 'you') return afflictYou(fight, { [id]: amount });
  return changeEnemies(fight, all, (opponent) => afflictEnemy(fight, opponent, { [id]: amount }));
}

export const gainBlock = (fight: Fight, amount: number): Fight => ({
  ...fight,
  block: fight.block + blockGained(amount, fight.statuses),
});

export const healPlayer = (fight: Fight, amount: number): Fight => ({
  ...fight,
  health: Math.min(fight.maxHealth, fight.health + amount),
});

export function drawCards(fight: Fight, count: number, random: Random): Fight {
  let { drawPile, discard } = fight;
  const hand = [...fight.hand];
  for (let i = 0; i < count; i++) {
    if (drawPile.length === 0) {
      drawPile = shuffle(discard, random);
      discard = [];
    }
    if (drawPile.length === 0) break;
    hand.push(drawPile[0]);
    drawPile = drawPile.slice(1);
  }
  return { ...fight, drawPile, discard, hand };
}

export function shuffle(cards: Card[], random: Random): Card[] {
  const shuffled = [...cards];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}
