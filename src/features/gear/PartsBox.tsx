import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { type Material, MATERIALS } from '../../game/items/materials.ts';
import type { Save } from '../../game/save/save.ts';
import { type CircuitId, CIRCUITS } from '../../game/world/circuits.ts';
import { Note } from '../../ui/components';
import { Frame } from '../../ui/Frame';
import { MaterialGrid } from '../../ui/items/MaterialGrid';
import { Press } from '../../ui/Press';
import { colors, fonts } from '../../ui/theme';
import { CircuitIcon } from '../study/CircuitIcon';

/** The special parts you own: the ones for every item, and those of each Circuit behind its icon. */
export function PartsBox({ owned }: { owned: Save['materials'] }) {
  const [open, setOpen] = useState<CircuitId | null>(null);
  const countOf = ({ id }: Material) => owned[id] ?? 0;
  const grid = (materials: Material[]) => (
    <MaterialGrid
      slim
      entries={materials.map((material) => ({ material, text: `× ${countOf(material)}`, dim: countOf(material) === 0 }))}
    />
  );
  const partsOf = (id: CircuitId) => MATERIALS.filter(({ circuit }) => circuit === id);

  return (
    <>
      <Frame glitching={false} style={styles.panel}>
        <Text style={styles.title}>For every item</Text>
        {grid(MATERIALS.filter(({ circuit }) => !circuit))}
      </Frame>
      <View style={styles.row}>
        {CIRCUITS.map(({ id, name }) => {
          const isOpen = id === open;
          const total = partsOf(id).reduce((sum, material) => sum + countOf(material), 0);
          return (
            <Press
              key={id}
              sound="toggle"
              accessibilityRole="button"
              accessibilityLabel={`${name} parts, you have ${total}`}
              accessibilityState={{ expanded: isOpen }}
              onPress={() => setOpen(isOpen ? null : id)}
              style={styles.circuit}
            >
              <Frame
                color={isOpen ? colors.accent : colors.line}
                fill={isOpen ? colors.accentFill : colors.panel}
                glitching={isOpen}
                style={styles.box}
              >
                <CircuitIcon id={id} size={24} />
                <Text style={[styles.count, total === 0 && styles.none]}>× {total}</Text>
              </Frame>
            </Press>
          );
        })}
      </View>
      {open && (
        <Frame color={colors.accent} style={styles.panel}>
          <Text style={styles.title}>Only from the {CIRCUITS.find(({ id }) => id === open)!.name}</Text>
          {grid(partsOf(open))}
        </Frame>
      )}
      {!open && <Note>Tip: tap a Circuit's icon to see the parts you only find there.</Note>}
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  circuit: { flex: 1 },
  panel: { paddingHorizontal: 14, paddingVertical: 11, gap: 6 },
  title: { color: colors.text, fontFamily: fonts.bold, fontSize: 14 },
  box: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 48 },
  count: { color: colors.accent, fontFamily: fonts.bold, fontSize: 15 },
  none: { color: colors.muted },
});
