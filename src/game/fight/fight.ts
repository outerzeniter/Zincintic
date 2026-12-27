import type { Card } from '../items/items.ts';
import { afflictYou, drawCards, shuffle, takeHit } from './actions.ts';
import { bossArrives, callIn, newOpponent } from './arrivals.ts';
import { canSee, distance, isSame, placeEnemies, type Size, SMALL, startTile, type Tile } from './board.ts';
import { type Effect, effectRules, isOnEnemy, type Perk, type Trigger } from './effects.ts';
import { type Enemy, isAimed, type Move } from './enemies.ts';
import { gearById } from './enemyGear.ts';
import { typeById } from './enemyTypes.ts';
import { type Actor, enemyOrder, isWaiting, startOrder } from './order.ts';
import {
  blowUp, drag, dropProp, hasYou, isCovered, leap, moveEnemy, propsHitBy, pulse, stepPaths, walkTo, wearCover, whyMissed, OUT_OF_REACH,
} from './positions.ts';
import { type PlacedProp, placeProps, propById, type PropId } from './props.ts';
import { addStatuses, afterTurn, blockGained, damageBack, hitDamage, isFrozen, type Statuses } from './statuses.ts';
import { ownEffects, placeTrap, readyTrap, spring, type Trap, trapTiles } from './traps.ts';
import { statusesAt } from './zones.ts';

export const CHARGE_PER_TURN = 3;
export const HAND_SIZE = 5;
/** The first step of each turn is free. */
export const STEP_COST = 1;
export const SHOT_COST = 1;
const FROZEN_CHARGE = 1;

/** Returns a number from 0 up to 1, like Math.random. Tests pass their own. */
export type Random = () => number;

export type Opponent = {
  enemy: Enemy;
  health: number;
  block: number;
  statuses: Statuses;
  /** Statuses that reacted with each other since your last card or turn, by name. */
  reactions: string[];
  tile: Tile;
  /** How many of its moves it has made. One that couldn't reach you is tried again. */
  moved: number;
  /** Something held it back past your turn, so it has to act before that can happen again. */
  held: boolean;
  /** It is down, and you saw that happen. */
  beaten: boolean;
};

export type Fight = {
  opponents: Opponent[];
  /** The enemy that cards and item effects go for. Always one still standing. */
  target: number;
  health: number;
  maxHealth: number;
  block: number;
  statuses: Statuses;
  reactions: string[];
  charge: number;
  /** Charge that enemies took from your next turn. */
  drained: number;
  turn: number;
  drawPile: Card[];
  hand: Card[];
  discard: Card[];
  /** The effects of equipped items, and how often the moment for each has come up. */
  perks: { perk: Perk; count: number }[];
  size: Size;
  /** How many tiles you and the enemies can see, or null without fog. */
  sight: number | null;
  /** Who acts next. See order.ts. */
  order: Actor[];
  /** Where the player stands. */
  tile: Tile;
  /** Where the player stood when this turn started. The enemies' next moves are aimed there. */
  aimedAt: Tile;
  /** Whether the free step of this turn is gone. */
  stepped: boolean;
  /** Each step slides on until something is in the way. */
  slick: boolean;
  props: PlacedProp[];
  /** The ones you put down that haven't gone off yet, oldest first. */
  traps: Trap[];
  /** How many props one attack can have in the room at the same time, and how many traps you can. */
  mostDrops: number;
  /** Turns up once everyone else is beaten. */
  coming: Enemy | null;
  /** The turn it did. */
  arrivedOn: number | null;
  /** The enemies that a boss can call in. */
  helpers: Enemy[];
  result: 'fighting' | 'won' | 'lost';
};

type Setup = {
  deck: Card[];
  perks?: Perk[];
  enemies: Enemy[];
  maxHealth: number;
  props?: PropId[];
  slick?: boolean;
  size?: Size;
  sight?: number;
  boss?: Enemy;
  helpers?: Enemy[];
  mostDrops?: number;
};

export function startFight(
  { deck, perks = [], enemies, maxHealth, props = [], slick = false, size = SMALL, sight, boss, helpers = [], mostDrops = 2 }: Setup,
  random: Random,
): Fight {
  const start = startTile(size);
  const tiles = placeEnemies(size, enemies.length, random);
  const fight: Fight = {
    opponents: enemies.map((enemy, index) => ({
      ...newOpponent(enemy, tiles[index]),
      statuses: gearById(enemy.gear)?.startsWith ?? {},
    })),
    target: 0,
    health: maxHealth,
    maxHealth,
    block: 0,
    statuses: {},
    reactions: [],
    charge: CHARGE_PER_TURN,
    drained: 0,
    turn: 1,
    drawPile: shuffle(deck, random),
    hand: [],
    discard: [],
    perks: perks.map((perk) => ({ perk, count: 0 })),
    size,
    sight: sight ?? null,
    order: startOrder(enemies.length),
    tile: start,
    aimedAt: start,
    stepped: false,
    slick,
    props: placeProps(size, props, [start, ...tiles], random),
    traps: [],
    mostDrops,
    coming: boss ?? null,
    arrivedOn: null,
    helpers,
    result: 'fighting',
  };
  const ready = drawCards(settle(fight), HAND_SIZE, random);
  return fire(fire(ready, 'fightStart', random), 'turnStart', random);
}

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
const SEARCHING: Move = { name: 'Searching' };

export const isSeen = (fight: Fight, { health, tile }: Opponent) => health > 0 && canSee(fight, tile);

export function chooseTarget(fight: Fight, target: number): Fight {
  const opponent = fight.opponents[target];
  return opponent && isSeen(fight, opponent) ? { ...fight, target } : fight;
}

export function canPlay(fight: Fight, card: Card): boolean {
  if (fight.result !== 'fighting' || card.cost > fight.charge) return false;
  if (card.trap) return trapTiles(fight).length > 0;
  // A card that only does something to enemies needs one in sight.
  return !card.effects.every(isOnEnemy) || isSeen(fight, fight.opponents[fight.target]);
}

export const isAttack = (card: Card) => card.effects.some(({ type }) => type === 'damage');

/** Plays a card from your hand. A trap also needs the tile it goes on. */
export function playCard(fight: Fight, handIndex: number, random: Random, tile?: Tile): Fight {
  const card = fight.hand[handIndex];
  if (!card || !canPlay(fight, card)) return fight;
  if (card.trap && !trapTiles(fight).some((free) => tile && isSame(free, tile))) return fight;

  const effects = (card.trap ? ownEffects(card) : card.effects).map((effect) => ({ ...effect, reach: card.reach }));
  const echoes = fight.statuses.echo ?? 0;
  let played: Fight = {
    ...forgetReactions(fight),
    charge: fight.charge - card.cost,
    hand: fight.hand.filter((_, index) => index !== handIndex),
    statuses: { ...fight.statuses, echo: Math.max(0, echoes - 1) },
  };
  const times = echoes > 0 ? 2 : 1;
  for (let i = 0; i < times; i++) played = apply(played, effects, random);
  if (card.trap) played = placeTrap(played, card, tile!, times);
  played = fire(played, isAttack(card) ? 'attack' : 'support', random);
  // The played card is discarded after drawing, so a draw card can't draw itself again.
  return { ...played, discard: [...played.discard, card] };
}

function apply(fight: Fight, effects: Effect[], random: Random): Fight {
  const beaten = beatenIn(fight);
  let next = fight;
  for (const effect of effects) {
    if (next.result !== 'fighting') return next;
    next = settle(effectRules(effect.type).apply(next, effect, random));
  }
  return celebrate(next, beaten, random);
}

/** How many enemies are down. */
export const beatenIn = (fight: Fight) => fight.opponents.filter(({ health }) => health === 0).length;

/** Sets off the item effects that were waiting for this moment. */
function fire(fight: Fight, when: Trigger, random: Random): Fight {
  let next = fight;
  fight.perks.forEach(({ perk }, index) => {
    if (perk.when !== when || next.result !== 'fighting') return;
    const count = next.perks[index].count + 1;
    next = { ...next, perks: next.perks.map((p, i) => (i === index ? { perk, count } : p)) };
    if (count % (perk.every ?? 1) === 0) next = apply(next, perk.effects, random);
  });
  return next;
}

/** Sets off effects for each enemy beaten since this many were. */
function celebrate(fight: Fight, before: number, random: Random): Fight {
  const beaten = beatenIn(fight) - before;
  let next = fight;
  for (let i = 0; i < beaten; i++) next = fire(next, 'beaten', random);
  return next;
}

/** Nobody goes down out of your sight: something in the fog holds on until you find it. */
function keepUnseen(fight: Fight): Fight {
  if (fight.opponents.every(({ health, beaten }) => health > 0 || beaten)) return fight;
  return {
    ...fight,
    opponents: fight.opponents.map((opponent) => {
      if (opponent.health > 0 || opponent.beaten) return opponent;
      return canSee(fight, opponent.tile) ? { ...opponent, beaten: true } : { ...opponent, health: 1 };
    }),
  };
}

/**
 * Wins the fight once every enemy is down, unless a boss is still to come, and loses it when you are.
 * Otherwise it keeps the target on an enemy in sight.
 */
function settle(changed: Fight): Fight {
  const fight = keepUnseen(changed);
  if (fight.opponents.every(({ health }) => health === 0)) {
    if (!fight.coming) return { ...fight, result: 'won' };
    if (fight.health > 0) return settle(bossArrives(fight, fight.coming));
  }
  if (fight.health === 0) return { ...fight, result: 'lost' };
  if (isSeen(fight, fight.opponents[fight.target])) return fight;
  const away = ({ tile }: Opponent) => distance(fight.tile, tile);
  const [nearest] = fight.opponents
    .filter((opponent) => opponent.health > 0)
    .sort((a, b) => Number(isSeen(fight, b)) - Number(isSeen(fight, a)) || away(a) - away(b));
  return { ...fight, target: fight.opponents.indexOf(nearest) };
}

/** What the next step costs. */
export const stepCost = ({ stepped }: Fight) => (stepped ? STEP_COST : 0);

/** The steps you can take right now, each with the tiles it crosses. On slick floors that can be many. */
export const possibleSteps = (fight: Fight): Tile[][] =>
  fight.result === 'fighting' && fight.charge >= stepCost(fight) ? stepPaths(fight) : [];

/** Where those steps end. */
export const reachableTiles = (fight: Fight): Tile[] => possibleSteps(fight).map((path) => path[path.length - 1]);

export function step(fight: Fight, tile: Tile, random: Random): Fight {
  if (!reachableTiles(fight).some((reachable) => isSame(reachable, tile))) return fight;
  const paid = { ...forgetReactions(fight), charge: fight.charge - stepCost(fight), stepped: true };
  return settle(walkTo(paid, tile, random));
}

export const canShoot = (fight: Fight, prop: PlacedProp) =>
  fight.result === 'fighting' && fight.charge >= SHOT_COST && propById(prop.id).blast !== undefined;

/** Blows up a prop from wherever you stand. */
export function shoot(fight: Fight, prop: PlacedProp, random: Random): Fight {
  if (!canShoot(fight, prop)) return fight;
  const paid = { ...forgetReactions(fight), charge: fight.charge - SHOT_COST };
  return celebrate(settle(blowUp(paid, prop)), beatenIn(fight), random);
}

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

function enemyTurn(fight: Fight, index: number, move: Move, random: Random): Fight {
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

const forgetReactions = (fight: Fight): Fight => ({
  ...fight,
  reactions: [],
  opponents: fight.opponents.map((opponent) => ({ ...opponent, reactions: [] })),
});
