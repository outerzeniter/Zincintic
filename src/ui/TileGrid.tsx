import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from './theme';

export type Tile = {
  id: string;
  name: string;
  picture: ReactNode;
  /** Leave out for something that hasn't been found yet. */
  onPress?: () => void;
};

/** Three pictures to a row, each with its name. */
export function TileGrid({ tiles }: { tiles: Tile[] }) {
  return (
    <View style={styles.grid}>
      {tiles.map(({ id, name, picture, onPress }) => (
        <Pressable
          key={id}
          accessibilityRole="button"
          accessibilityLabel={name}
          accessibilityState={{ disabled: !onPress }}
          disabled={!onPress}
          onPress={onPress}
          style={({ pressed }) => [styles.tile, !onPress && styles.unknown, pressed && styles.pressed]}
        >
          <View style={styles.picture}>{picture}</View>
          <Text style={styles.name} numberOfLines={2}>
            {name}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

/** Stands in for the picture of something not found yet. */
export const UnknownPicture = () => <Text style={styles.question}>?</Text>;

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: {
    width: '31%',
    alignItems: 'center',
    padding: 6,
    gap: 4,
    borderWidth: 1,
    borderColor: colors.heading,
    backgroundColor: colors.panel,
  },
  unknown: { borderColor: colors.line, borderStyle: 'dashed', opacity: 0.7 },
  pressed: { backgroundColor: colors.accentFill },
  picture: { height: 84, alignSelf: 'stretch', justifyContent: 'center' },
  name: { minHeight: 34, color: colors.text, fontFamily: fonts.body, fontSize: 13, lineHeight: 17, textAlign: 'center' },
  question: { color: colors.muted, fontFamily: fonts.heading, fontSize: 32, textAlign: 'center' },
});
