// Ending your turn: everyone and everything else acts, and then you get a new hand.

import { drawCards } from './actions.ts';
import type { Move } from './enemies.ts';
import { enemyTurn, nextMove, SEARCHING } from './enemyMoves.ts';
import {
  beatenIn, celebrate, CHARGE_PER_TURN, type Fight, fire, forgetReactions, FROZEN_CHARGE, HAND_SIZE, 
  type Random, settle,
} from './fight.ts';
import { moveEnemy, pulse } from './positions.ts';
import { type PlacedProp, propById } from './props.ts';
import { afterTurn, isFrozen } from './statuses.ts';
import { readyTrap, spring, type Trap } from './traps.ts';

/** One enemy's move, and the fight right after it. */
export type EnemyStep = { enemy: number; move: Move; fight: Fight };

/** What a prop did after the enemies acted, and the fight right after it. */
export type PropStep = { prop: PlacedProp; fight: Fight };

/** A trap of yours that went off, and the fight right after it. */
export type TrapStep = { trap: Trap; fight: Fight };

/** Everything that happened, in order. */
type Turn = { steps: (EnemyStep | PropStep | TrapStep)[]; fight: Fight };

export const endTurn = (fight: Fight, random: Random): Fight => playTurn(fight, random).fight;

/**
 * Your statuses wear down, traps next to enemies go off, the enemies before you in the order act, then you
 * get a fresh hand and they move. Also returns what everyone and everything did on the way there, so the
 * screen can show it step by step.
 */
export function playTurn(fight: Fight, random: Random): Turn {
  const steps: Turn['steps'] = [];
  if (fight.result !== 'fighting') return { steps, fight };
  const springTraps = (before: Fight): Fight => {
    let after = before;
    for (let trap = readyTrap(after); trap && after.result === 'fighting'; trap = readyTrap(after)) {
      after = settle(spring(after, trap));
      steps.push({ trap, fight: after });
    }
    return after;
  };

  let next = fire(forgetReactions(fight), 'turnEnd', random);
  if (next.result !== 'fighting') return { steps, fight: next };
  const worn = afterTurn(next.statuses);
  next = settle({
    ...next,
    statuses: worn.statuses,
    health: Math.max(0, next.health - worn.damage),
  });

  const { health } = next;
  const beaten = beatenIn(next);
  next = springTraps(next);
  const acted: number[] = [];
  while (next.result === 'fighting' && next.order[0] !== 'you') {
    const [index, ...others] = next.order as number[];
    next = { ...next, order: others };
    if (next.opponents[index].health === 0) continue;
    const move = nextMove(next, next.opponents[index]);
    next = settle(enemyTurn(next, index, move, random));
    next = { ...next, order: [...next.order, index] };
    acted.push(index);
    if (move !== SEARCHING) steps.push({ enemy: index, move, fight: next });
    // It may have leapt next to one, or called someone in there.
    next = springTraps(next);
  }
  for (const prop of next.props.filter(({ id }) => propById(id).pulse)) {
    if (next.result !== 'fighting') break;
    const before = next;
    next = settle(pulse(next, prop));
    if (hasChanged(before, next)) steps.push({ prop, fight: next });
  }
  const hurt = next.health < health;
  next = celebrate(next, beaten, random);
  if (next.result !== 'fighting') return { steps, fight: next };

  next = drawCards(
    {
      ...next,
      block: Math.min(next.block, next.statuses.keep ?? 0),
      charge: Math.max(FROZEN_CHARGE, (isFrozen(next.statuses) ? FROZEN_CHARGE : CHARGE_PER_TURN) - next.drained),
      drained: 0,
      turn: next.turn + 1,
      aimedAt: next.tile,
      stepped: false,
      order: [...next.order.slice(1), 'you'],
      hand: [],
      discard: [...next.discard, ...next.hand],
    },
    HAND_SIZE,
    random,
  );
  for (const index of acted) {
    next = moveEnemy(next, index, nextMove(next, next.opponents[index]), random);
  }
  const standing = beatenIn(next);
  next = celebrate(springTraps(settle(next)), standing, random);
  if (hurt) next = fire(next, 'hurt', random);
  return { steps, fight: fire(next, 'turnStart', random) };
}

/** Whether anyone was hurt, healed or moved. */
const hasChanged = (before: Fight, after: Fight) =>
  before.health !== after.health || before.tile !== after.tile ||
  after.opponents.some(({ health, tile }, i) => health !== before.opponents[i].health || tile !== before.opponents[i].tile);
