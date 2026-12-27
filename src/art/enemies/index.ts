import type { Art } from '../art.ts';
import { COOLANT_ENEMIES } from './coolant.ts';
import { DARK_ENEMIES } from './dark.ts';
import { GARDEN_ENEMIES } from './garden.ts';
import { STARTER_ENEMIES } from './starter.ts';

/** The picture of every enemy, by the ids in src/game/fight/enemies.ts. */
export const ENEMY_ART: Record<string, Art> = {
  ...STARTER_ENEMIES,
  ...COOLANT_ENEMIES,
  ...GARDEN_ENEMIES,
  ...DARK_ENEMIES,
};
