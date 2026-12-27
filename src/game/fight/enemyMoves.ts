// What an enemy does next, and what happens when it does.

import { afflictYou, takeHit } from './actions.ts';
import { callIn } from './arrivals.ts';
import { isAimed, type Move } from './enemies.ts';
import { gearById } from './enemyGear.ts';
import { typeById } from './enemyTypes.ts';
import type { Fight, Opponent, Random } from './fight.ts';
import {
  blowUp, drag, dropProp, hasYou, isCovered, leap, OUT_OF_REACH, propsHitBy, wearCover, whyMissed,
} from './positions.ts';
import { addStatuses, afterTurn, blockGained, damageBack, hitDamage, isFrozen, type Statuses } from './statuses.ts';
import { statusesAt } from './zones.ts';

/** The enemy's next move, with what it will really do to you after statuses, cover and your steps. */
export function nextMove(fight: Fight, opponent: Opponent): Move {
  const { statuses } = opponent;
  if (isFrozen(statuses)) return { name: 'Frozen' };
  const move = plannedMove(fight, opponent);
  // A support doesn't need to see you to help its team.
  if (!hasYou(fight, opponent)) return move.helps ? move : SEARCHING;
  if (!isAimed(move)) return move;
  const misses = whyMissed(fight, opponent, move);
  if (misses) return { ...move, misses };
  if (!move.damage) return move;
  const damage = hitDamage(move.damage, statusesAt(fight, opponent), statusesAt(fight, fight));
  return { ...move, damage: isCovered(fight, opponent, move) ? Math.floor(damage / 2) : damage };
}

/** A boss at half its health or below fights in another way. */
export const isEnraged = ({ enemy, health }: Opponent) => !!enemy.rage && health > 0 && health <= enemy.health / 2;

/** The move whose turn it is, with what its gear adds. A support with nobody left to help only attacks. */
function plannedMove(fight: Fight, opponent: Opponent): Move {
  const { opponents } = fight;
  const { gear, rage } = opponent.enemy;
  const moves = rage && isEnraged(opponent) ? rage : opponent.enemy.moves;
  const isAlone = opponents.every((other) => other === opponent || other.health === 0);
  const possible = isAlone ? moves.filter(({ helps }) => !helps) : moves;
  const next = possible[opponent.moved % possible.length];
  const allowed = next.drops && hasDroppedEnough(fight, opponent, next) ? { ...next, drops: undefined } : next;
  const move = allowed.block ? { ...allowed, block: blockGained(allowed.block, opponent.statuses) } : allowed;
  const extra = gearById(gear)?.helps;
  if (!move.helps || !extra) return move;
  const { block, heal } = move.helps;
  return { ...move, helps: { ...move.helps, block: block && block + extra, heal: heal && heal + extra } };
}

const dropperOf = ({ opponents }: Fight, opponent: Opponent, { name }: Move) =>
  `${opponents.indexOf(opponent)} ${name}`;

function hasDroppedEnough(fight: Fight, opponent: Opponent, move: Move): boolean {
  const dropper = dropperOf(fight, opponent, move);
  return fight.props.filter(({ droppedBy }) => droppedBy === dropper).length >= fight.mostDrops;
}

/** What an enemy does while it can't see you. */
export const SEARCHING: Move = { name: 'Searching' };

export function enemyTurn(fight: Fight, index: number, move: Move, random: Random): Fight {
  const after = attack(fight, index, move);
  if (after.health === 0 || after.opponents[index].health === 0) return after;
  let next = after;
  if (!move.misses) {
    if (move.pulls) next = drag(next, 'you', next.opponents[index].tile, move.pulls);
    next = { ...next, drained: next.drained + (move.drains ?? 0) };
  }
  if (move.leaps) next = leap(next, index);
  if (move.summons) next = callIn(next, move.summons);
  return move.drops ? dropProp(next, move.drops, dropperOf(fight, fight.opponents[index], move), random) : next;
}

/** The part of a move that hits you and changes the enemy itself. */
function attack(fight: Fight, index: number, move: Move): Fight {
  let opponent = fight.opponents[index];
  let you = fight;
  if (move.damage !== undefined && !move.misses) {
    if (move.breaks) you = { ...you, block: 0 };
    for (let i = 0; i < (move.times ?? 1); i++) you = takeHit(you, move.damage);
    opponent = takeHit(opponent, damageBack(statusesAt(fight, fight)));
  }
  if (opponent.health > 0) {
    const worn = afterTurn(opponent.statuses);
    const healed = Math.min(opponent.enemy.health, opponent.health + (move.heal ?? 0));
    opponent = {
      ...opponent,
      health: Math.max(0, healed - worn.damage),
      block: move.block ?? 0,
      statuses: addStatuses(worn.statuses, move.gains ?? {}),
      moved: opponent.moved + (move === SEARCHING || move.misses === OUT_OF_REACH ? 0 : 1),
      held: false,
    };
  }
  const team = helpTeam(fight, index, move);
  let after: Fight = {
    ...(move.misses ? you : afflictYou(you, inflicted(fight, you, opponent, move))),
    opponents: team.map((other, i) => (i === index ? opponent : other)),
  };
  // It doesn't swing at all when you are too far away, so nothing blows up either.
  if (move.damage === undefined || move.misses === OUT_OF_REACH) return after;
  if (!move.misses && isCovered(fight, opponent, move)) after = wearCover(after);
  return propsHitBy(fight, opponent, move).reduce(blowUp, after);
}

/** Gives every other enemy still standing what a support's move holds. */
function helpTeam({ opponents }: Fight, index: number, { helps }: Move): Opponent[] {
  if (!helps) return opponents;
  const { block = 0, heal = 0, gains = {} } = helps;
  return opponents.map((other, i) =>
    i === index || other.health === 0
      ? other
      : {
          ...other,
          health: Math.min(other.enemy.health, other.health + heal),
          block: other.block + blockGained(block, other.statuses),
          statuses: addStatuses(other.statuses, gains),
        },
  );
}

/** What a move puts on you. The enemy's type and gear only add to hits that get past your block. */
function inflicted(before: Fight, after: Fight, { enemy }: Opponent, move: Move): Statuses {
  const own = move.inflicts ?? {};
  if (after.health === before.health) return own;
  const byType = addStatuses(own, typeById(enemy.type).onHit ?? {});
  return addStatuses(byType, gearById(enemy.gear)?.onHit ?? {});
}
