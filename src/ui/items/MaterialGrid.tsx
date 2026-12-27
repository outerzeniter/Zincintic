import { StyleSheet, Text, View } from 'react-native';

import { MATERIAL_ART } from '../../art/materials.ts';
import type { Material } from '../../game/items/materials.ts';
import { AsciiArt } from '../shared/AsciiArt';
import { colors, fonts } from '../shared/theme';

type Props = {
  /** The text goes under the name, such as "× 3" or "40% chance". */
  entries: { material: Material; text: string; dim?: boolean }[];
};

/** Special parts as small tiles with their pictures. */
export function MaterialGrid({ entries }: Props) {
  return (
    <View style={styles.grid}>
      {entries.map(({ material: { id, name }, text, dim }) => (
        <View key={id} accessible accessibilityLabel={`${name}, ${text}`} style={[styles.tile, dim && styles.dim]}>
          <AsciiArt art={MATERIAL_ART[id]} maxFontSize={9} style={styles.art} />
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.text}>{text}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tile: {
    flexGrow: 1,
    flexBasis: 78,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.panel,
  },
  dim: { opacity: 0.5 },
  art: { width: 68, height: 44 },
  name: { color: colors.text, fontFamily: fonts.body, fontSize: 13, textAlign: 'center' },
  text: { color: colors.accent, fontFamily: fonts.bold, fontSize: 14, textAlign: 'center' },
});
