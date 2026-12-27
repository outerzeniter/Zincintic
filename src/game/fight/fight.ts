// A fight: how it starts, and what you can do in it. Enemies are in enemyMoves.ts and the end of a turn is in turns.ts.

import type { Card } from '../items/items.ts';
import { drawCards, shuffle } from './actions.ts';
import { aimOf, needsEnemy } from './aim.ts';
import { bossArrives, newOpponent } from './arrivals.ts';
import { canSee, distance, isSame, placeEnemies, type Size, SMALL, startTile, type Tile } from './board.ts';
import { type Effect, effectRules, type Perk, type Reach, type Trigger } from './effects.ts';
import type { Enemy } from './enemies.ts';
import { gearById } from './enemyGear.ts';
import { type Actor, startOrder } from './order.ts';
import { blowUp, stepPaths, walkTo } from './positions.ts';
import { type PlacedProp, placeProps, propById, type PropId } from './props.ts';
import type { Statuses } from './statuses.ts';
import { ownEffects, placeTrap, type Trap, trapTiles } from './traps.ts';

export const CHARGE_PER_TURN = 3;
export const HAND_SIZE = 5;
/** What a step costs after the free ones of a turn. */
export const STEP_COST = 1;
/** With a melee weapon you have to get up close, so more of your steps are free. */
const FREE_STEPS = 1;
const FREE_MELEE_STEPS = 2;
export const SHOT_COST = 1;
export const FROZEN_CHARGE = 1;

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
  /** How many steps you took this turn. */
  steps: number;
  /** How far your weapon gets. */
  reach: Reach;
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
  reach?: Reach;
};

export function startFight(
  { deck, perks = [], enemies, maxHealth, props = [], slick = false, size = SMALL, sight, boss, helpers = [], mostDrops = 2, reach = 'far' }: Setup,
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
    steps: 0,
    reach,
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

export const isSeen = (fight: Fight, { health, tile }: Opponent) => health > 0 && canSee(fight, tile);

export function chooseTarget(fight: Fight, target: number): Fight {
  const opponent = fight.opponents[target];
  return opponent && isSeen(fight, opponent) ? { ...fight, target } : fight;
}

export function canPlay(fight: Fight, card: Card): boolean {
  if (fight.result !== 'fighting' || card.cost > fight.charge) return false;
  if (card.trap) return trapTiles(fight).length > 0;
  return !needsEnemy(card) || aimOf(fight, card) !== undefined;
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
    target: needsEnemy(card) ? aimOf(fight, card)! : fight.target,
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
export function fire(fight: Fight, when: Trigger, random: Random): Fight {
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
export function celebrate(fight: Fight, before: number, random: Random): Fight {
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
export function settle(changed: Fight): Fight {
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
export const stepCost = ({ steps, reach }: Fight) =>
  steps < (reach === 'far' ? FREE_STEPS : FREE_MELEE_STEPS) ? 0 : STEP_COST;

/** The steps you can take right now, each with the tiles it crosses. On slick floors that can be many. */
export const possibleSteps = (fight: Fight): Tile[][] =>
  fight.result === 'fighting' && fight.charge >= stepCost(fight) ? stepPaths(fight) : [];

/** Where those steps end. */
export const reachableTiles = (fight: Fight): Tile[] => possibleSteps(fight).map((path) => path[path.length - 1]);

export function step(fight: Fight, tile: Tile, random: Random): Fight {
  if (!reachableTiles(fight).some((reachable) => isSame(reachable, tile))) return fight;
  const paid = { ...forgetReactions(fight), charge: fight.charge - stepCost(fight), steps: fight.steps + 1 };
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

export const forgetReactions = (fight: Fight): Fight => ({
  ...fight,
  reactions: [],
  opponents: fight.opponents.map((opponent) => ({ ...opponent, reactions: [] })),
});
