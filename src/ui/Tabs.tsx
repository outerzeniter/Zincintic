import { StyleSheet, Text, View } from 'react-native';

import { Press } from './Press';
import { colors, fonts } from './theme';

export type TabId = 'circuit' | 'missions' | 'gear' | 'codex';

const TABS: { id: TabId; name: string }[] = [
  { id: 'circuit', name: 'Circuit' },
  { id: 'missions', name: 'Missions' },
  { id: 'gear', name: 'Gear' },
  { id: 'codex', name: 'Codex' },
];

type Props = { selected: TabId; onSelect: (tab: TabId) => void; marked: TabId[] };

/** The main menu. Marked tabs have something to collect. */
export function Tabs({ selected, onSelect, marked }: Props) {
  return (
    <View accessibilityRole="tablist" style={styles.bar}>
      {TABS.map(({ id, name }) => {
        const chosen = id === selected;
        const isMarked = marked.includes(id);
        return (
          <Press
            outlined
            sound="tab"
            key={id}
            accessibilityRole="tab"
            accessibilityLabel={isMarked ? `${name}, something to collect` : name}
            accessibilityState={{ selected: chosen }}
            onPress={() => onSelect(id)}
            style={[styles.tab, chosen && styles.chosen]}
          >
            <Text style={[styles.text, chosen && styles.chosenText]}>
              {name}
              {isMarked && ' *'}
            </Text>
          </Press>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: colors.background, gap: 6, paddingHorizontal: 12 },
  tab: {
    flex: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 3,
    borderColor: colors.line,
  },
  chosen: { borderColor: colors.accent },
  text: { color: colors.muted, fontFamily: fonts.body, fontSize: 15 },
  chosenText: { color: colors.accent, fontFamily: fonts.bold },
});
