import { StyleSheet, Text, View } from 'react-native';

import { MATERIAL_ART } from '../../art/materials.ts';
import type { Material } from '../../game/items/materials.ts';
import { AsciiArt } from '../shared/AsciiArt';
import { colors, fonts } from '../shared/theme';

type Props = {
  /** The text goes under the name, such as "× 3" or "40% chance". */
  entries: { material: Material; text: string; dim?: boolean }[];
  /** Low tiles, with the picture next to the text. */
  slim?: boolean;
};

/** Special parts as small tiles with their pictures. */
export function MaterialGrid({ entries, slim }: Props) {
  return (
    <View style={styles.grid}>
      {entries.map(({ material: { id, name }, text, dim }) => (
        <View key={id} accessible accessibilityLabel={`${name}, ${text}`} style={[styles.tile, slim && styles.slimTile, dim && styles.dim]}>
          <AsciiArt art={MATERIAL_ART[id]} maxFontSize={9} style={slim ? styles.slimArt : styles.art} />
          <View style={slim && styles.slimText}>
            <Text style={[styles.name, slim && styles.left]}>{name}</Text>
            <Text style={[styles.text, slim && styles.left]}>{text}</Text>
          </View>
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
  slimTile: { flexDirection: 'row', flexBasis: 130, gap: 8, paddingVertical: 3 },
  slimArt: { width: 46, height: 30 },
  slimText: { flex: 1 },
  left: { textAlign: 'left', lineHeight: 17 },
  dim: { opacity: 0.5 },
  art: { width: 68, height: 44 },
  name: { color: colors.text, fontFamily: fonts.body, fontSize: 13, textAlign: 'center' },
  text: { color: colors.accent, fontFamily: fonts.bold, fontSize: 14, textAlign: 'center' },
});
