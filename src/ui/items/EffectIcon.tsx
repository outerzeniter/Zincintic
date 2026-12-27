import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { TINTS } from '../../art/art.ts';
import { EFFECT_ICONS } from '../../art/icons.ts';
import type { Effect, EffectId } from '../../game/fight/effects.ts';
import { EFFECT_TINTS } from '../shared/coloredText';
import { colors } from '../shared/theme';

const DOTS = 9;

const paths = new Map<EffectId, string>();

/** One square for each filled dot. Made once for each icon. */
function pathOf(type: EffectId): string {
  const known = paths.get(type);
  if (known) return known;
  const path = EFFECT_ICONS[type]
    .trim()
    .split('\n')
    .flatMap((line, y) => [...line].map((dot, x) => (dot === '#' ? `M${x} ${y}h1v1h-1z` : '')))
    .join('');
  paths.set(type, path);
  return path;
}

/** A small picture of what an effect does. */
export function EffectIcon({ type, size = 16 }: { type: EffectId; size?: number }) {
  const tint = EFFECT_TINTS[type];
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${DOTS} ${DOTS}`} aria-hidden>
      <Path d={pathOf(type)} fill={tint ? TINTS[tint] : colors.text} />
    </Svg>
  );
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
