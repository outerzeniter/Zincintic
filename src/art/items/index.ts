// The pictures on cards and item pages, by the item's id. An item without a picture uses the one of its class.
// The characters listed under `glow` or `tints` flicker by themselves. How to edit them: README.md in src/art.

import type { Tints } from '../art.ts';
import { ARMOR_ART } from './armor.ts';
import { EVOLVED_ART } from './evolved.ts';
import { TOOL_ART } from './tools.ts';
import { WEAPON_ART } from './weapons/index.ts';

export { CLASS_ART } from './classes.ts';

export type ItemPicture = {
  picture: string;
  /** Characters that take the color of what the item does, such as red for burn. */
  glow?: string;
  /** Characters that always have the same color. */
  tints?: Tints;
};

export const ITEM_ART: Record<string, ItemPicture> = {
  ...WEAPON_ART,
  ...ARMOR_ART,
  ...TOOL_ART,
  ...EVOLVED_ART,
};
