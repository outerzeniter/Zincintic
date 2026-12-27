import type { StyleProp, ViewStyle } from 'react-native';

import { type Art, flicker, type Tint } from '../../art/art.ts';
import { CLASS_ART, ITEM_ART } from '../../art/items/index.ts';
import type { EffectId } from '../../game/fight/effects.ts';
import { effectsOf, type ItemId, ITEMS, itemStats, maxLevel, NOT_UPGRADED } from '../../game/items/items.ts';
import { AsciiArt } from '../shared/AsciiArt';
import { EFFECT_TINTS } from '../shared/coloredText';
import { colors } from '../shared/theme';

type Props = {
  id: ItemId;
  animated?: boolean;
  maxFontSize?: number;
  style?: StyleProp<ViewStyle>;
};

/** An item's own picture, or its class's picture until it has one. Evolved items stand out. */
export function ItemArt({ id, ...rest }: Props) {
  return (
    <AsciiArt art={artOf(id)} color={ITEMS[id].from ? colors.accent : colors.heading} {...rest} />
  );
}

/** What an item is mostly about, such as burn. Items that only deal damage have none. */
export function tintOf(id: ItemId): Tint | undefined {
  const item = ITEMS[id];
  // Its own effect counts first, then its cards, then what upgrades can add.
  const all = effectsOf(itemStats(id, { ...NOT_UPGRADED, added: maxLevel(id) }));
  const types: EffectId[] = [...item.perk.effects, ...all].map(({ type }) => type);
  return types.map((type) => EFFECT_TINTS[type]).find(Boolean);
}

/** Rifles are too long for a small tile. */
export const isWide = (id: ItemId) => ITEMS[id].itemClass === 'Blasters';

const pictures = new Map<ItemId, Art>();

/** Made once for each item, because the pictures never change. */
function artOf(id: ItemId): Art {
  const known = pictures.get(id);
  if (known) return known;
  const { picture, glow = '', tints } = ITEM_ART[id] ?? CLASS_ART[ITEMS[id].itemClass];
  const colored = tints ?? { [tintOf(id) ?? 'power']: glow };
  const art = { frames: flicker(picture, Object.values(colored).join('')), tints: colored };
  pictures.set(id, art);
  return art;
}
