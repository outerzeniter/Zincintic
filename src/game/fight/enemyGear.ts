// Gear that enemies can carry on top of their type. The two can react: a Thermal enemy with a cryo
// tank burns and chills you at once, which sets off a thermal shock. See synthesis.ts.

import type { RoleId } from './roles.ts';
import type { Statuses } from './statuses.ts';

export type EnemyGear = {
  id: string;
  name: string;
  text: string;
  /** Who can carry it. Everyone if left out. */
  roles?: RoleId[];
  /** What its hits leave on the player when they get past block. */
  onHit?: Statuses;
  /** What the enemy has when the fight starts. */
  startsWith?: Statuses;
  /** How many more tiles its close attacks reach. */
  reach?: number;
  /** Lets it attack when you are right next to it. */
  blade?: boolean;
  /** Added to the block and healing it gives its team. */
  helps?: number;
};

const ATTACKERS: RoleId[] = ['melee', 'ranged'];

export const ENEMY_GEAR: EnemyGear[] = [
  { id: 'flame-nozzle', name: 'Flame nozzle', text: 'Its hits also burn.', roles: ATTACKERS, onHit: { burn: 2 } },
  { id: 'cryo-tank', name: 'Cryo tank', text: 'Its hits also chill.', roles: ATTACKERS, onHit: { chill: 2 } },
  { id: 'toxin-sprayer', name: 'Toxin sprayer', text: 'Its hits also poison.', roles: ATTACKERS, onHit: { poison: 1 } },
  { id: 'shock-baton', name: 'Shock baton', text: 'Its hits also shock.', roles: ATTACKERS, onHit: { shock: 2 } },
  { id: 'acid-drip', name: 'Acid drip', text: 'Its hits also rust, so you get less block.', roles: ATTACKERS, onHit: { rust: 2 } },
  { id: 'extender-arm', name: 'Extender arm', text: 'Its close attacks reach 1 tile further.', roles: ['melee'], reach: 1 },
  { id: 'gun-blade', name: 'Gun-blade', text: 'It can also attack when you are right next to it.', roles: ['ranged'], blade: true },
  { id: 'overclock-chip', name: 'Overclock chip', text: 'Its hits deal 1 more damage.', roles: ATTACKERS, startsWith: { power: 1 } },
  { id: 'spiked-plating', name: 'Spiked plating', text: 'You take 1 damage for each attack on it.', startsWith: { thorns: 1 } },
  { id: 'signal-booster', name: 'Signal booster', text: 'Gives its team 2 more block and healing.', roles: ['support'], helps: 2 },
];

/** The gear someone with this role can carry. */
export const gearFor = (role: RoleId) => ENEMY_GEAR.filter(({ roles }) => !roles || roles.includes(role));

export const gearById = (id: string | undefined) => ENEMY_GEAR.find((gear) => gear.id === id);
