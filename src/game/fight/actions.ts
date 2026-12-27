// The basic things effects are made of. Each takes a fight and returns the changed one.

import type { Card } from '../items/items.ts';
import { canHit } from './aim.ts';
import type { Effect } from './effects.ts';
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

/** Changes the target, or every enemy, as long as you can get to them from where you stand. */
function changeEnemies(fight: Fight, { all, reach }: Pick<Effect, 'all' | 'reach'>, change: (o: Opponent) => Opponent): Fight {
  return {
    ...fight,
    opponents: fight.opponents.map((opponent, index) =>
      (all || index === fight.target) && canHit(fight, reach, opponent) ? change(opponent) : opponent,
    ),
  };
}

export function hitEnemies(fight: Fight, effect: Effect): Fight {
  const { amount, times = 1, pierce } = effect;
  const mine = statusesAt(fight, fight);
  let back = 0;
  const hit = changeEnemies(fight, effect, (opponent) => {
    const theirs = statusesAt(fight, opponent);
    back += damageBack(theirs);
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

export function putStatus(fight: Fight, id: StatusId, effect: Omit<Effect, 'type'>, goesOn: 'enemy' | 'you'): Fight {
  const { amount } = effect;
  if (goesOn === 'you') return afflictYou(fight, { [id]: amount });
  return changeEnemies(fight, effect, (opponent) => afflictEnemy(fight, opponent, { [id]: amount }));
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
