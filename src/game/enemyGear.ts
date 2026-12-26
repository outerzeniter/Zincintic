// Gear that enemies can carry on top of their type. The two can react: a Thermal enemy with a cryo
// tank burns and chills you at once, which sets off a thermal shock. See synthesis.ts.

import type { Statuses } from './statuses.ts';

export type EnemyGear = {
  id: string;
  name: string;
  text: string;
  /** What its hits leave on the player when they get past block. */
  onHit?: Statuses;
  /** What the enemy has when the fight starts. */
  startsWith?: Statuses;
};

export const ENEMY_GEAR: EnemyGear[] = [
  { id: 'flame-nozzle', name: 'Flame nozzle', text: 'Its hits also burn.', onHit: { burn: 2 } },
  { id: 'cryo-tank', name: 'Cryo tank', text: 'Its hits also chill.', onHit: { chill: 2 } },
  { id: 'toxin-sprayer', name: 'Toxin sprayer', text: 'Its hits also poison.', onHit: { poison: 1 } },
  { id: 'shock-baton', name: 'Shock baton', text: 'Its hits also shock.', onHit: { shock: 2 } },
  { id: 'spiked-plating', name: 'Spiked plating', text: 'You take 1 damage for each attack on it.', startsWith: { thorns: 1 } },
  { id: 'overclock-chip', name: 'Overclock chip', text: 'Its hits deal 1 more damage.', startsWith: { power: 1 } },
];

export const gearById = (id: string | undefined) => ENEMY_GEAR.find((gear) => gear.id === id);
