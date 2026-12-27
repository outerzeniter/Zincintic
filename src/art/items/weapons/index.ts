// The pictures of weapons that aren't evolved, with a file for each class.

import type { ItemPicture } from '../index.ts';
import { BLASTERS_ART } from './blasters.ts';
import { BOWS_ART } from './bows.ts';
import { DAGGERS_ART } from './daggers.ts';
import { FLAILS_ART } from './flails.ts';
import { HAMMERS_ART } from './hammers.ts';
import { SPEARS_ART } from './spears.ts';
import { STAFFS_ART } from './staffs.ts';
import { SWORDS_ART } from './swords.ts';
import { WHIPS_ART } from './whips.ts';

export const WEAPON_ART: Record<string, ItemPicture> = {
  ...SWORDS_ART,
  ...SPEARS_ART,
  ...BOWS_ART,
  ...HAMMERS_ART,
  ...DAGGERS_ART,
  ...BLASTERS_ART,
  ...FLAILS_ART,
  ...WHIPS_ART,
  ...STAFFS_ART,
};
