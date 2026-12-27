// What an enemy is made of. Its type gives it an effect of its own, one thing that can't hurt it
// and one that hurts it more. The player has no type: only items give the player effects.

import type { Statuses, StatusId } from './statuses.ts';

export type EnemyType = 'machine' | 'thermal' | 'cryo' | 'toxic' | 'volt' | 'void' | 'artillery';

type TypeRules = {
  id: EnemyType;
  name: string;
  /** What is special about it. */
  text: string;
  immune: StatusId;
  /** This status counts double on it. */
  weakTo: StatusId;
  startBlock?: number;
  /** What its hits leave on the player when they get past block. */
  onHit?: Statuses;
  /** Fires in an arc: cover doesn't help, and it can hit you without seeing you. */
  indirect?: boolean;
};

export const ENEMY_TYPES: TypeRules[] = [
  { id: 'machine', name: 'Machine', text: 'Armor plating gives it 4 block at the start.', immune: 'poison', weakTo: 'shock', startBlock: 4 },
  { id: 'thermal', name: 'Thermal', text: 'Runs red hot. Its hits burn.', immune: 'burn', weakTo: 'chill', onHit: { burn: 2 } },
  { id: 'cryo', name: 'Cryo', text: 'Leaks coolant. Its hits chill.', immune: 'chill', weakTo: 'burn', onHit: { chill: 2 } },
  { id: 'toxic', name: 'Toxic', text: 'Runs infected code. Its hits poison.', immune: 'poison', weakTo: 'burn', onHit: { poison: 1 } },
  { id: 'volt', name: 'Volt', text: 'Carries a live current. Its hits shock.', immune: 'shock', weakTo: 'chill', onHit: { shock: 2 } },
  { id: 'void', name: 'Void', text: 'Missing data. Its hits weaken you.', immune: 'chill', weakTo: 'shock', onHit: { weaken: 1 } },
  { id: 'artillery', name: 'Artillery', text: 'Fires over cover and out of the fog. Its hits weaken you.', immune: 'shock', weakTo: 'burn', onHit: { weaken: 2 }, indirect: true },
];

export const typeById = (id: EnemyType) => ENEMY_TYPES.find((type) => type.id === id)!;

/** What is left of statuses put on this type of enemy: none, the same, or double. */
export function changedByType(type: EnemyType, statuses: Statuses): Statuses {
  const { immune, weakTo } = typeById(type);
  const changed = { ...statuses };
  if (changed[immune]) delete changed[immune];
  if (changed[weakTo]) changed[weakTo] *= 2;
  return changed;
}
