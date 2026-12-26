// The basic things effects are made of. Each takes a fight and returns the changed one.

import type { Effect } from './effects.ts';
import type { Fight, Opponent, Random } from './fight.ts';
import type { Card } from './items.ts';
import { damageBack, hitDamage, type StatusId, type Statuses } from './statuses.ts';
import { mixStatuses } from './synthesis.ts';
import { changedByType } from './types.ts';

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

/** Changes the target, or every enemy still standing. */
function changeEnemies(fight: Fight, all: boolean | undefined, change: (o: Opponent) => Opponent): Fight {
  return {
    ...fight,
    opponents: fight.opponents.map((opponent, index) =>
      opponent.health > 0 && (all || index === fight.target) ? change(opponent) : opponent,
    ),
  };
}

export function hitEnemies(fight: Fight, { amount, all, times = 1, pierce }: Effect): Fight {
  let back = 0;
  const hit = changeEnemies(fight, all, (opponent) => {
    back += damageBack(opponent.statuses);
    let struck = opponent;
    for (let i = 0; i < times; i++) {
      struck = takeHit(struck, hitDamage(amount, fight.statuses, opponent.statuses), pierce);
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

export function putStatus(
  fight: Fight,
  id: StatusId,
  amount: number,
  goesOn: 'enemy' | 'you',
  all?: boolean,
): Fight {
  if (goesOn === 'you') return afflict(fight, { [id]: amount });
  return changeEnemies(fight, all, (opponent) =>
    afflict(opponent, changedByType(opponent.enemy.type, { [id]: amount })),
  );
}

export const gainBlock = (fight: Fight, amount: number): Fight => ({
  ...fight,
  block: fight.block + amount,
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
