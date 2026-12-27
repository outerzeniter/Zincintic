import { MINI_BOSSES } from '../../game/fight/enemyList/miniBosses.ts';
import type { Art } from '../art.ts';
import { BOSS_ART, plated } from './bosses.ts';
import { COOLANT_ENEMIES } from './coolant.ts';
import { DARK_ENEMIES } from './dark.ts';
import { GARDEN_ENEMIES } from './garden.ts';
import { STARTER_ENEMIES } from './starter.ts';

const DRAWN: Record<string, Art> = {
  ...STARTER_ENEMIES,
  ...COOLANT_ENEMIES,
  ...GARDEN_ENEMIES,
  ...DARK_ENEMIES,
  ...BOSS_ART,
};

/** The picture of every enemy, by the ids in src/game/fight/enemyList. */
export const ENEMY_ART: Record<string, Art> = {
  ...DRAWN,
  ...Object.fromEntries(
    Object.values(MINI_BOSSES)
      .flat()
      .flatMap(({ id, enhances }) => (enhances ? [[id, plated(DRAWN[enhances])]] : [])),
  ),
};
