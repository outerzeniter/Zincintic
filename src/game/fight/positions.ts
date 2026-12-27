// Where everyone stands and what that does: stepping, cover, picking things up and blowing them up.

import { afflictEnemy, afflictYou, takeHit } from './actions.ts';
import { REACH_TILES } from './aim.ts';
import { canSee, DIRECTIONS, distance, isInArea, isSame, keyOf, nextTile, type Tile, tilesOf } from './board.ts';
import { effectRules } from './effects.ts';
import { type Enemy, isAimed, type Move } from './enemies.ts';
import { gearById } from './enemyGear.ts';
import { typeById } from './enemyTypes.ts';
import type { Fight, Opponent, Random } from './fight.ts';
import { type PlacedProp, propById, type PropId } from './props.ts';
import { isWithinReach } from './zones.ts';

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
  // On slick floors you slide on, but with a melee weapon you catch yourself as soon as you can hit someone.
  const { reach } = fight;
  const catches = (tile: Tile) =>
    reach !== 'far' && fight.opponents.some((other) => other.health > 0 && distance(other.tile, tile) <= REACH_TILES[reach]);
  while (next && isFree(fight, next) && (path.length === 0 || (fight.slick && !catches(path[path.length - 1])))) {
    path.push(next);
    next = nextTile(fight.size, next, direction);
  }
  return path;
}

/** The tiles that each step you can take crosses. The last one is where it ends. */
export const stepPaths = (fight: Fight): Tile[][] =>
  DIRECTIONS.map((direction) => pathOf(fight, direction)).filter((path) => path.length > 0);

/** Goes to a tile one step away and picks up what is on the way there. */
export function walkTo(fight: Fight, tile: Tile, random: Random): Fight {
  const path = stepPaths(fight).find((tiles) => isSame(tiles[tiles.length - 1], tile));
  if (!path) return fight;
  const isOnPath = (prop: PlacedProp) =>
    propById(prop.id).gives !== undefined && path.some((crossed) => isSame(crossed, prop.tile));
  let next: Fight = { ...fight, tile: throughGate(fight, tile), props: fight.props.filter((prop) => !isOnPath(prop)) };
  for (const { id } of fight.props.filter(isOnPath)) {
    for (const effect of propById(id).gives ?? []) next = effectRules(effect.type).apply(next, effect, random);
  }
  return next;
}

/** Where you come out when you step here: at the other gate, or just here. */
function throughGate(fight: Fight, tile: Tile): Tile {
  const isGate = (prop: PlacedProp) => propById(prop.id).gate === true;
  if (!fight.props.some((prop) => isGate(prop) && isSame(prop.tile, tile))) return tile;
  const other = fight.props.find((prop) => isGate(prop) && !isSame(prop.tile, tile) && isFree(fight, prop.tile));
  return other?.tile ?? tile;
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

export function isNearBlast({ id, tile: center }: PlacedProp, tile: Tile): boolean {
  if (propById(id).blast?.lines) return center.row === tile.row || center.column === tile.column;
  return distance(center, tile) <= 1;
}

/** Blows up a prop and hurts everyone its blast reaches. */
export function blowUp(fight: Fight, prop: PlacedProp): Fight {
  const { blast } = propById(prop.id);
  if (!blast || !fight.props.includes(prop)) return fight;
  const hit = isNearBlast(prop, fight.tile) ? afflictYou(takeHit(fight, blast.damage), blast.statuses) : fight;
  return {
    ...hit,
    props: fight.props.filter((other) => other !== prop),
    opponents: fight.opponents.map((opponent) =>
      opponent.health > 0 && isNearBlast(prop, opponent.tile)
        ? afflictEnemy(fight, takeHit(opponent, blast.damage), blast.statuses)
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

/** You, or the index of an enemy. */
type Body = 'you' | number;

const putAt = (fight: Fight, body: Body, tile: Tile): Fight =>
  body === 'you'
    ? { ...fight, tile }
    : { ...fight, opponents: fight.opponents.map((opponent, i) => (i === body ? { ...opponent, tile } : opponent)) };

/** Moves someone towards a place, or away from it when `tiles` is below 0, until something is in the way. */
export function drag(fight: Fight, body: Body, center: Tile, tiles: number): Fight {
  let next = fight;
  for (let i = 0; i < Math.abs(tiles); i++) {
    const from = body === 'you' ? next.tile : next.opponents[body].tile;
    const away = (tile: Tile) => Math.hypot(tile.column - center.column, tile.row - center.row) * Math.sign(tiles);
    const [to] = DIRECTIONS.map((direction) => nextTile(fight.size, from, direction))
      .filter((tile): tile is Tile => !!tile && canBePut(next, body, tile) && away(tile) < away(from))
      .sort((a, b) => away(a) - away(b));
    if (!to) return next;
    next = putAt(next, body, to);
  }
  return next;
}

/** Nobody lands on a prop, and the front row stays yours. */
export const canBePut = (fight: Fight, body: Body, tile: Tile) =>
  isFree(fight, tile) && !propAt(fight, tile) && (body === 'you' || tile.row < fight.size.rows - 1);

/** Puts an enemy on a free tile right next to you, if there is one. */
export function leap(fight: Fight, index: number): Fight {
  const { tile: from } = fight.opponents[index];
  const [to] = tilesOf(fight.size)
    .filter((tile) => distance(tile, fight.tile) === 1 && canBePut(fight, index, tile))
    .sort((a, b) => distance(a, from) - distance(b, from));
  return to && distance(from, fight.tile) > 1 ? putAt(fight, index, to) : fight;
}

/** Puts a prop on a free corner next to you, where it can't shut you in. */
export function dropProp(fight: Fight, id: PropId, droppedBy: string, random: Random): Fight {
  const corners = tilesOf(fight.size).filter(
    ({ column, row }) =>
      Math.abs(column - fight.tile.column) === 1 && Math.abs(row - fight.tile.row) === 1
      && canBePut(fight, NOBODY, { column, row })
      && !fight.traps.some(({ tile }) => isSame(tile, { column, row })),
  );
  if (corners.length === 0) return fight;
  const tile = corners[Math.floor(random() * corners.length)];
  return { ...fight, props: [...fight.props, { id, tile, hitsLeft: propById(id).hits ?? 1, droppedBy }] };
}

/** Not you, so the front row stays empty. */
export const NOBODY = -1;

/** What a prop does to everyone close to it once the enemies have acted. */
export function pulse(fight: Fight, prop: PlacedProp): Fight {
  const { damage = 0, heal = 0, statuses = {}, pulls = 0, crush = 0 } = propById(prop.id).pulse ?? {};
  let next = fight;
  if (isWithinReach(prop, fight.tile)) next = drag(next, 'you', prop.tile, pulls);
  fight.opponents.forEach(({ health, tile }, index) => {
    if (health > 0 && isWithinReach(prop, tile)) next = drag(next, index, prop.tile, pulls);
  });
  const change = <T extends { health: number; block: number; tile: Tile }>(body: T, maxHealth: number): T => {
    const hit = damage + (distance(body.tile, prop.tile) <= 1 ? crush : 0);
    const hurt = takeHit(body, hit);
    return { ...hurt, health: Math.min(maxHealth, hurt.health + heal) };
  };
  const you = isWithinReach(prop, next.tile) ? afflictYou(change(next, next.maxHealth), statuses) : next;
  return {
    ...you,
    opponents: next.opponents.map((opponent) =>
      opponent.health > 0 && isWithinReach(prop, opponent.tile)
        ? afflictEnemy(next, change(opponent, opponent.enemy.health), statuses)
        : opponent,
    ),
  };
}
