import type { StyleProp, ViewStyle } from 'react-native';

import { CLASS_ART, ITEM_ART } from '../art/items.ts';
import { type ItemId, ITEMS } from '../game/items.ts';
import { AsciiArt } from './AsciiArt';
import { colors } from './theme';

type Props = { id: ItemId; maxFontSize?: number; style?: StyleProp<ViewStyle> };

/** An item's own picture, or its class's picture until it has one. Evolved items stand out. */
export function ItemArt({ id, maxFontSize, style }: Props) {
  const { itemClass, from } = ITEMS[id];
  return (
    <AsciiArt
      art={ITEM_ART[id] ?? CLASS_ART[itemClass]}
      color={from ? colors.accent : colors.heading}
      maxFontSize={maxFontSize}
      style={style}
    />
  );
}
