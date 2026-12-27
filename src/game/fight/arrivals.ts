// Enemies that turn up in the middle of a fight: bosses, and whoever they call in.

import { distance, isSame, tilesOf } from './board.ts';
import type { Enemy } from './enemies.ts';
import { typeById } from './enemyTypes.ts';
import type { Fight, Opponent } from './fight.ts';
import { canBePut, NOBODY } from './positions.ts';

/** Part of your full health that you get back when a boss arrives. */
const BREATHER = 0.25;
/** Close enough to see each other through the fog, far enough that you get to act first. */
const ARRIVES_AT = 3;
/** Most enemies that can stand next to a boss before it stops calling in more. */
const MOST_HELPERS = 2;

export const newOpponent = (enemy: Enemy, tile: Opponent['tile']): Opponent => ({
  enemy,
  health: enemy.health,
  block: typeById(enemy.type).startBlock ?? 0,
  statuses: {},
  reactions: [],
  tile,
  moved: 0,
  held: false,
  beaten: false,
});

/** Puts one more enemy in the room, at the end of the line. */
function join(fight: Fight, enemy: Enemy): Fight {
  const off = (tile: Opponent['tile']) => Math.abs(distance(tile, fight.tile) - ARRIVES_AT);
  const middle = (fight.size.columns - 1) / 2;
  const [tile] = tilesOf(fight.size)
    .filter((free) => canBePut(fight, NOBODY, free))
    .sort((a, b) => off(a) - off(b) || Math.abs(a.column - middle) - Math.abs(b.column - middle));
  return tile ? put(fight, enemy, tile) : fight;
}

const put = (fight: Fight, enemy: Enemy, tile: Opponent['tile']): Fight => ({
  ...fight,
  opponents: [...fight.opponents, newOpponent(enemy, tile)],
  order: [...fight.order, fight.opponents.length],
});

/** In a room that is full of props, a boss flattens one of them to get in. */
function breakIn(fight: Fight, boss: Enemy): Fight {
  const flattened = fight.props.find(({ tile }) => tile.row < fight.size.rows - 1 && !isSame(tile, fight.tile))!;
  return put({ ...fight, props: fight.props.filter((prop) => prop !== flattened) }, boss, flattened.tile);
}

/** The boss steps in once everyone else is down. You catch your breath, and it only acts after your next turn. */
export function bossArrives(fight: Fight, boss: Enemy): Fight {
  const breather = Math.round(fight.maxHealth * BREATHER);
  const health = Math.min(fight.maxHealth, fight.health + breather);
  const joined = join(fight, boss);
  return {
    ...(joined === fight ? breakIn(fight, boss) : joined),
    health,
    coming: null,
    arrivedOn: fight.turn,
    target: fight.opponents.length,
  };
}

export function callIn(fight: Fight, id: string): Fight {
  const helper = fight.helpers.find((enemy) => enemy.id === id);
  const standing = fight.opponents.filter(({ health }) => health > 0).length;
  return helper && standing <= MOST_HELPERS ? join(fight, helper) : fight;
}
