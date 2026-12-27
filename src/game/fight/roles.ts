// How an enemy fights. Every enemy has one of these roles, next to its type.

import type { Enemy } from './enemies.ts';

export type RoleId = 'melee' | 'ranged' | 'support';

type Role = { id: RoleId; name: string; text: string };

export const ROLES: Role[] = [
  {
    id: 'melee',
    name: 'Melee',
    text: 'Runs up to you and hits the tiles around itself. Step out of its red tiles and it hits nothing.',
  },
  {
    id: 'ranged',
    name: 'Ranged',
    text: "Shoots at where you stand and backs away. It can't shoot you when you are right next to it.",
  },
  {
    id: 'support',
    name: 'Support',
    text: 'Protects its team and weakens you. It never comes alone.',
  },
];

export const roleById = (id: RoleId) => ROLES.find((role) => role.id === id)!;

/** Someone who only helps others is no use alone, so supports come last and never by themselves. */
export function teamUp<T extends Pick<Enemy, 'role'>>(enemies: T[]): T[] {
  const fighters = enemies.filter(({ role }) => role !== 'support');
  return fighters.length === 0 ? enemies : [...fighters, ...enemies.filter(({ role }) => role === 'support')];
}
