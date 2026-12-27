import { StyleSheet, View } from 'react-native';

import { TINTS } from '../../art/art.ts';
import { EFFECT_ICONS } from '../../art/icons.ts';
import type { Effect, EffectId } from '../../game/fight/effects.ts';
import { EFFECT_TINTS } from '../shared/coloredText';
import { DotIcon } from '../shared/DotIcon';
import { colors } from '../shared/theme';

/** A small picture of what an effect does. */
export function EffectIcon({ type, size }: { type: EffectId; size?: number }) {
  const tint = EFFECT_TINTS[type];
  return <DotIcon picture={EFFECT_ICONS[type]} color={tint ? TINTS[tint] : colors.text} size={size} />;
}

type Props = { effects: Effect[]; size?: number; inRow?: boolean };

/** The icon of everything a card or an item does, each one once, below or next to each other. */
export function EffectIcons({ effects, size, inRow = false }: Props) {
  return (
    <View style={[styles.icons, inRow && styles.row]}>
      {[...new Set(effects.map(({ type }) => type))].map((type) => (
        <EffectIcon key={type} type={type} size={size} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  icons: { gap: 4 },
  row: { flexDirection: 'row', flexWrap: 'wrap' },
});
