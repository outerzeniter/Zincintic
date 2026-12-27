// Every item in the game, as plain data. The codex, loot, equipment, upgrades and fights all read
// this list.
//
// To add one, copy a similar item in one of the files next to this one, give it its own name, and add its id (the name in lower
// case, with dashes for spaces) to a Circuit's loot in circuits.ts. An item has:
//   - a line of text about it
//   - the cards it puts in your deck (weapons get theirs from their class)
//   - perk(name, moment, effects, every): the effect only it has. Moments are in effects.ts.
//   - two extras that upgrades can add: more cards, or another perk
// Its picture is in src/art/items/index.ts, and its class's picture is used until it has its own.

import type { Item } from '../items.ts';
import { ARMOR_ITEMS } from './armor.ts';
import { CLOSE_WEAPONS } from './closeWeapons.ts';
import { EVOLVED } from './evolved.ts';
import { FAR_WEAPONS } from './farWeapons.ts';
import { TOOLS } from './tools.ts';

export const ITEM_LIST: Item[] = [...CLOSE_WEAPONS, ...FAR_WEAPONS, ...ARMOR_ITEMS, ...TOOLS, ...EVOLVED];
