import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '../shared/theme';

/** The look of every health bar in the game. Change these to restyle them all at once. */
const LOOK = {
  height: 10,
  full: colors.heading,
  low: colors.danger,
  /** The bar changes to the low colour at or below this share of full health. */
  lowAt: 0.3,
  empty: '#0d2412',
  border: colors.line,
};

/** A bare one is only the bar, for a box that shows the numbers in its header. */
type Props = { name: string; health: number; max: number; block?: number; bare?: boolean };

export function HealthBar({ name, health, max, block = 0, bare = false }: Props) {
  const share = health / max;
  return (
    <View
      style={styles.root}
      accessible
      accessibilityLabel={`${name}, ${health} of ${max} health${block ? `, ${block} block` : ''}`}
    >
      {!bare && (
        <View style={styles.labels}>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.numbers}>
            {block > 0 && `+${block} block  `}
            {health}/{max}
          </Text>
        </View>
      )}
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            { width: `${share * 100}%`, backgroundColor: share <= LOOK.lowAt ? LOOK.low : LOOK.full },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 4 },
  labels: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 8 },
  name: { color: colors.text, fontFamily: fonts.bold, fontSize: 15 },
  numbers: { color: colors.text, fontFamily: fonts.body, fontSize: 14 },
  track: {
    height: LOOK.height,
    borderWidth: 1,
    borderColor: LOOK.border,
    backgroundColor: LOOK.empty,
  },
  fill: { height: '100%' },
});
