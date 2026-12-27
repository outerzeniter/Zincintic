// What an enemy is. The enemies themselves are plain data in enemyList/, one file for each Circuit, and
// their pictures are in src/art/enemies/ under the same ids.
// Each one needs at least one move that attacks and one that defends. A support helps its team instead.

import type { Area } from './board.ts';
import { BOSSES } from './enemyList/bosses.ts';
import { COOLANT } from './enemyList/coolant.ts';
import { DARK } from './enemyList/dark.ts';
import { GARDEN } from './enemyList/garden.ts';
import { MINI_BOSSES } from './enemyList/miniBosses.ts';
import { STARTER } from './enemyList/starter.ts';
import type { EnemyType } from './enemyTypes.ts';
import { propById, type PropId } from './props.ts';
import type { RoleId } from './roles.ts';
import { type Statuses, STATUSES, type StatusId } from './statuses.ts';

export type Move = {
  name: string;
  damage?: number;
  /** How many times it hits. Block and armor count for each hit. */
  times?: number;
  /** Your block is gone before it hits. */
  breaks?: boolean;
  block?: number;
  heal?: number;
  /** Statuses it gives itself, such as thorns or power. */
  gains?: Statuses;
  /** Statuses it puts on the player, even through block. */
  inflicts?: Statuses;
  /** What it gives every other enemy. */
  helps?: { block?: number; heal?: number; gains?: Statuses };
  /** Drags you this many tiles towards it, or pushes you away when it is below 0. */
  pulls?: number;
  /** Charge you have less next turn. */
  drains?: number;
  /** Lands right next to you, wherever you are. */
  leaps?: boolean;
  /** Leaves this prop on a corner next to you. */
  drops?: PropId;
  /** The id of an enemy it calls in, as long as it has fewer than two others with it. */
  summons?: EnemyId;
  /** Hits the tiles around the enemy itself, or the ones around you. Left out, its role decides. */
  from?: 'close' | 'far';
  /** How many tiles around the enemy a close attack hits. 1 if left out. */
  reach?: number;
  /** The tiles a far attack hits around where you stood when it took aim. A cross if left out. See board.ts. */
  area?: Area;
  /** Why it does nothing to you where you stand. Worked out during a fight. */
  misses?: string;
};

/** Whether it goes for the player at all. */
export const isAimed = ({ damage, inflicts, pulls, drains }: Move) =>
  [damage, inflicts, pulls, drains].some((part) => part !== undefined);

export type Enemy = {
  id: string;
  name: string;
  role: RoleId;
  /** Its type gives it an effect of its own. See enemyTypes.ts. */
  type: EnemyType;
  /** The id of extra gear, given out when a room is opened. See enemyGear.ts. */
  gear?: string;
  health: number;
  /** Moves are used in order, then repeat, and the next one is always shown to the player. */
  moves: Move[];
  /** Bosses and mini-bosses turn up once everyone else in the room is beaten. */
  rank?: Rank;
  /** The id of the plain enemy that this is a stronger version of. */
  enhances?: EnemyId;
  /** What it does instead once it is down to half its health. */
  rage?: Move[];
};

export type Rank = 'boss' | 'mini';

const LIST: Enemy[] = [
  ...STARTER, ...COOLANT, ...GARDEN, ...DARK, ...Object.values(MINI_BOSSES).flat(), ...Object.values(BOSSES).flat(),
];

export type EnemyId = string;

export const ENEMIES: Record<EnemyId, Enemy> = Object.fromEntries(LIST.map((e) => [e.id, e]));

const describeStatuses = (statuses: Statuses = {}) =>
  (Object.entries(statuses) as [StatusId, number][]).map(([id, amount]) => STATUSES[id].text(amount));

/** Such as "Torch: 10 damage, burn 2 on you". */
export function describeMove(move: Move): string {
  const effects = [
    move.misses,
    !move.misses && move.breaks && 'breaks your block',
    !move.misses && move.damage !== undefined && `${move.damage} damage${move.times ? ` × ${move.times}` : ''}`,
    move.block && `${move.block} block`,
    move.heal && `heals ${move.heal}`,
    ...describeStatuses(move.gains),
    ...describeStatuses(move.misses ? {} : move.inflicts).map((text) => `${text} on you`),
    !move.misses && move.pulls && `${move.pulls > 0 ? 'pulls you' : 'pushes you'} ${Math.abs(move.pulls)}`,
    !move.misses && move.drains && `${move.drains} less charge for you`,
    move.leaps && 'lands next to you',
    move.drops && `drops a ${propById(move.drops).name.toLowerCase()} next to you`,
    move.summons && `calls in a ${ENEMIES[move.summons].name}`,
    move.helps?.block && `${move.helps.block} block for its team`,
    move.helps?.heal && `heals its team ${move.helps.heal}`,
    ...describeStatuses(move.helps?.gains).map((text) => `${text} for its team`),
  ].filter(Boolean);
  return effects.length > 0 ? `${move.name}: ${effects.join(', ')}` : move.name;
}
