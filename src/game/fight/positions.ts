// Where everyone stands and what that does: stepping, cover, picking things up and blowing them up.

import { afflict, takeHit } from './actions.ts';
import { canSee, DIRECTIONS, distance, isInArea, isSame, keyOf, nextTile, type Tile } from './board.ts';
import { effectRules } from './effects.ts';
import { type Enemy, isAimed, type Move } from './enemies.ts';
import { gearById } from './enemyGear.ts';
import { changedByType, typeById } from './enemyTypes.ts';
import type { Fight, Opponent, Random } from './fight.ts';
import { type PlacedProp, propById } from './props.ts';

const propAt = (fight: Fight, tile: Tile) => fight.props.find((prop) => isSame(prop.tile, tile));

export const enemyAt = (fight: Fight, tile: Tile) =>
  fight.opponents.findIndex((opponent) => opponent.health > 0 && isSame(opponent.tile, tile));

function isFree(fight: Fight, tile: Tile) {
  const prop = propAt(fight, tile);
  return !(prop && propById(prop.id).solid) && enemyAt(fight, tile) < 0 && !isSame(fight.tile, tile);
}

/** The tiles a step that way crosses. More than one on slick floors, none when something is in the way. */
function pathOf(fight: Fight, direction: Tile): Tile[] {
  const path: Tile[] = [];
  let next = nextTile(fight.size, fight.tile, direction);
  while (next && isFree(fight, next) && (fight.slick || path.length === 0)) {
    path.push(next);
    next = nextTile(fight.size, next, direction);
  }
  return path;
}

/** Where one step can take you. */
export const stepTiles = (fight: Fight): Tile[] =>
  DIRECTIONS.flatMap((direction) => pathOf(fight, direction).slice(-1));

/** Goes to a tile one step away and picks up what is on the way there. */
export function walkTo(fight: Fight, tile: Tile, random: Random): Fight {
  const path = DIRECTIONS.map((direction) => pathOf(fight, direction)).find(
    (tiles) => tiles.length > 0 && isSame(tiles[tiles.length - 1], tile),
  );
  if (!path) return fight;
  const isOnPath = (prop: PlacedProp) => path.some((crossed) => isSame(crossed, prop.tile));
  let next: Fight = { ...fight, tile, props: fight.props.filter((prop) => !isOnPath(prop)) };
  for (const { id } of fight.props.filter(isOnPath)) {
    for (const effect of propById(id).gives ?? []) next = effectRules(effect.type).apply(next, effect, random);
  }
  return next;
}

/** Whether an enemy could attack you from where it stands. Artillery doesn't have to see you. */
export const hasYou = (fight: Fight, { enemy, tile }: Opponent) =>
  canSee(fight, tile) || typeById(enemy.type).indirect === true;

/** Whether a move hits the tiles around the enemy itself, instead of the ones it takes aim at. */
const isClose = ({ role }: Enemy, { area, from }: Move) =>
  area !== 'room' && (from ?? (role === 'melee' ? 'close' : 'far')) === 'close';

/** How many tiles around itself an enemy hits. */
const reachOf = ({ gear }: Enemy, { reach = 1 }: Move) => reach + (gearById(gear)?.reach ?? 0);

/** Ranged enemies can't shoot someone who stands right next to them. */
const isTooClose = (fight: Fight, { enemy, tile }: Opponent, { area }: Move) =>
  enemy.role === 'ranged' && area !== 'room' && distance(tile, fight.tile) <= 1;

/** Whether an enemy's move reaches this tile. Shots go for where you were when your turn started. */
export function isInDanger(fight: Fight, opponent: Opponent, move: Move, tile: Tile): boolean {
  if (!isAimed(move)) return false;
  const { enemy } = opponent;
  if (isClose(enemy, move)) return distance(opponent.tile, tile) <= reachOf(enemy, move);
  if (isTooClose(fight, opponent, move)) return !!gearById(enemy.gear)?.blade && distance(opponent.tile, tile) <= 1;
  return isInArea(move.area ?? 'cross', fight.aimedAt, tile);
}

export const OUT_OF_REACH = "can't reach you";

/** Why a move does nothing to you where you stand, if it doesn't. */
export function whyMissed(fight: Fight, opponent: Opponent, move: Move): string | undefined {
  if (isInDanger(fight, opponent, move, fight.tile)) return undefined;
  if (isClose(opponent.enemy, move)) return OUT_OF_REACH;
  return isTooClose(fight, opponent, move) ? 'too close to shoot' : 'misses you';
}

/** Cover only stops shots, and not the ones that come from above. */
export const isCovered = (fight: Fight, { enemy }: Opponent, move: Move) =>
  !isClose(enemy, move) && !typeById(enemy.type).indirect && coverOf(fight) !== undefined;

/** What you are hiding behind, if anything. */
export function coverOf(fight: Fight): PlacedProp | undefined {
  const front = nextTile(fight.size, fight.tile, { column: 0, row: -1 });
  const prop = front && propAt(fight, front);
  return prop && propById(prop.id).hits ? prop : undefined;
}

export function wearCover(fight: Fight): Fight {
  const cover = coverOf(fight);
  if (!cover) return fight;
  const worn = { ...cover, hitsLeft: cover.hitsLeft - 1 };
  return { ...fight, props: fight.props.flatMap((prop) => (prop !== cover ? [prop] : worn.hitsLeft > 0 ? [worn] : [])) };
}

export const isNearBlast = (prop: PlacedProp, tile: Tile) => distance(prop.tile, tile) <= 1;

/** Blows up a prop and hurts everyone next to it. */
export function blowUp(fight: Fight, prop: PlacedProp): Fight {
  const { blast } = propById(prop.id);
  if (!blast || !fight.props.includes(prop)) return fight;
  const hit = isNearBlast(prop, fight.tile)
    ? afflict(takeHit(fight, blast.damage), blast.statuses)
    : fight;
  return {
    ...hit,
    props: fight.props.filter((other) => other !== prop),
    opponents: fight.opponents.map((opponent) =>
      opponent.health > 0 && isNearBlast(prop, opponent.tile)
        ? afflict(takeHit(opponent, blast.damage), changedByType(opponent.enemy.type, blast.statuses))
        : opponent,
    ),
  };
}

/** Every prop that can blow up and that this move hits. */
export const propsHitBy = (fight: Fight, opponent: Opponent, move: Move) =>
  fight.props.filter((prop) => propById(prop.id).blast && isInDanger(fight, opponent, move, prop.tile));

/** How far an enemy goes each turn while it is looking for you. */
const SEARCH_STEPS = 2;

/** How many tiles each role goes in one turn. */
const RUN_STEPS = 2;
/** Ranged enemies and supports back away from you until they are this far. */
const KEEP_AWAY = 2;

/**
 * Melee enemies run up to you to attack and take a step back to defend. The others keep away from you.
 * In the fog they all come looking for you. Artillery stays where it is.
 */
export function moveEnemy(fight: Fight, index: number, move: Move, random: Random): Fight {
  const { health, enemy, tile } = fight.opponents[index];
  if (health === 0 || move.name === 'Frozen' || typeById(enemy.type).indirect) return fight;
  const walk = (steps: number, closer: 1 | -1, until: (at: Tile) => boolean) => {
    let next = fight;
    for (let i = 0; i < steps && !until(next.opponents[index].tile); i++) next = walkEnemy(next, index, closer, random);
    return next;
  };
  if (!canSee(fight, tile)) return walk(SEARCH_STEPS, 1, () => false);
  if (enemy.role !== 'melee') return walk(RUN_STEPS, -1, (at) => distance(at, fight.tile) >= KEEP_AWAY);
  return isAimed(move) ? walk(RUN_STEPS, 1, (at) => distance(at, fight.tile) <= 1) : walk(1, -1, () => false);
}

/** How many steps an enemy needs from each tile to reach you, around props. Keyed like `keyOf`. */
export function stepsToYou(fight: Fight): Map<string, number> {
  const steps = new Map([[keyOf(fight.tile), 0]]);
  const reached = [fight.tile];
  for (const tile of reached) {
    for (const direction of DIRECTIONS) {
      const next = nextTile(fight.size, tile, direction);
      if (!next || steps.has(keyOf(next)) || propAt(fight, next)) continue;
      steps.set(keyOf(next), steps.get(keyOf(tile))! + 1);
      reached.push(next);
    }
  }
  return steps;
}

/** Goes one tile closer to you with 1, or further away with -1. */
function walkEnemy(fight: Fight, index: number, closer: 1 | -1, random: Random): Fight {
  const { tile } = fight.opponents[index];
  const all = stepsToYou(fight);
  const steps = (to: Tile) => all.get(keyOf(to)) ?? Infinity;
  const stays = (to: Tile) => closer === 1 || canSee(fight, to);
  const better = DIRECTIONS.map((direction) => nextTile(fight.size, tile, direction)).filter(
    // The front row stays yours, so enemies can't box you in.
    // Backing off never goes into the fog, where it couldn't do anything.
    (to): to is Tile => !!to && to.row < fight.size.rows - 1 && !propAt(fight, to) && isFree(fight, to)
      && stays(to) && (steps(tile) - steps(to)) * closer > 0,
  );
  if (better.length === 0) return fight;
  const to = better[Math.floor(random() * better.length)];
  return {
    ...fight,
    opponents: fight.opponents.map((opponent, i): Opponent => (i === index ? { ...opponent, tile: to } : opponent)),
  };
}
