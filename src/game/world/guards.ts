// Who is behind a door: the enemies, the boss after them and the ones it calls in.

import { ENEMIES, type Enemy, type EnemyId, type Move } from '../fight/enemies.ts';
import { gearFor } from '../fight/enemyGear.ts';
import { BOSSES } from '../fight/enemyList/bosses.ts';
import { MINI_BOSSES } from '../fight/enemyList/miniBosses.ts';
import { teamUp } from '../fight/roles.ts';
import { type Circuit, CIRCUITS } from './circuits.ts';
import { classById, type ClassId } from './classes.ts';

export type Visit = { room: number; classId: ClassId; seed: number };

/** The enemies in a room on this visit. The seed belongs to the visit, so a retry meets the same ones. */
export function guards({ rooms, joining }: Circuit, { room, classId, seed }: Visit): EnemyId[] {
  const { enemies, others = [] } = rooms[room];
  const groups = [enemies, ...others];
  const group = groups[seed % groups.length];
  const { extraEnemies } = classById(classId);
  if (extraEnemies < 0) return group.slice(0, Math.max(1, group.length + extraEnemies));
  // One of each is enough before anyone comes twice.
  const fresh = joining.filter((id) => !group.includes(id));
  const pool = [...fresh, ...joining.filter((id) => group.includes(id))];
  const joined = Array.from({ length: extraEnemies }, (_, index) => pool[(seed + index) % pool.length]);
  return teamUp([...group, ...joined].map((id) => ENEMIES[id])).map(({ id }) => id);
}

/** The boss or mini-boss that comes in after them, if the room has one. */
export function lastGuard({ id, rooms }: Circuit, { room, seed }: Visit): Enemy | undefined {
  const { guard, others = [] } = rooms[room];
  if (!guard) return undefined;
  const all = (guard === 'boss' ? BOSSES : MINI_BOSSES)[id];
  // Every group can come with every boss.
  return all[Math.floor(seed / (1 + others.length)) % all.length];
}

const HEALTH_PER_LAP = 0.15;
const DAMAGE_PER_LAP = 0.1;

function gearOf({ role }: Enemy, seed: number): string {
  const gear = gearFor(role);
  return gear[seed % gear.length].id;
}

/** Makes an enemy easier or harder by the session's class and earlier laps. */
function strengthener(laps: number, classId: ClassId) {
  const { health, damage } = classById(classId);
  const healthBy = health * (1 + laps * HEALTH_PER_LAP);
  const damageBy = damage * (1 + laps * DAMAGE_PER_LAP);
  const stronger = (move: Move) => (move.damage ? { ...move, damage: Math.round(move.damage * damageBy) } : move);
  return (enemy: Enemy): Enemy => ({
    ...enemy,
    health: Math.round(enemy.health * healthBy),
    moves: enemy.moves.map(stronger),
    rage: enemy.rage?.map(stronger),
  });
}

/** The enemies behind a door. */
export function enemiesFor(circuit: Circuit, laps: number, visit: Visit): Enemy[] {
  const { room, classId, seed } = visit;
  const { gear } = classById(classId);
  const strengthen = strengthener(laps, classId);
  // The very first room is for learning, so nobody there carries anything extra.
  const geared = circuit === CIRCUITS[0] && room === 0 && laps === 0 ? 0 : gear;

  return guards(circuit, visit).map((id, index) => {
    const enemy = ENEMIES[id];
    return {
      ...strengthen(enemy),
      gear: index < geared ? gearOf(enemy, seed + index * 5) : undefined,
    };
  });
}

export function bossFor(circuit: Circuit, laps: number, visit: Visit): Enemy | undefined {
  const boss = lastGuard(circuit, visit);
  return boss && strengthener(laps, visit.classId)(boss);
}

const HELPER_HEALTH = 0.5;

/** The enemies its boss can call in, with half their usual health. */
export function helpersFor(circuit: Circuit, laps: number, visit: Visit): Enemy[] {
  const { moves = [], rage = [] } = lastGuard(circuit, visit) ?? {};
  const ids = new Set([...moves, ...rage].flatMap(({ summons }) => summons ?? []));
  return [...ids]
    .map((id) => strengthener(laps, visit.classId)(ENEMIES[id]))
    .map((enemy) => ({ ...enemy, health: Math.round(enemy.health * HELPER_HEALTH) }));
}
