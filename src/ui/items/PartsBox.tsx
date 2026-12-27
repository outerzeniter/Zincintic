import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { type Material, MATERIALS } from '../../game/items/materials.ts';
import type { Save } from '../../game/save/save.ts';
import { CIRCUITS, type CircuitId } from '../../game/world/circuits.ts';
import { Name, Panel } from '../shared/components';
import { Frame } from '../shared/Frame';
import { Press } from '../shared/Press';
import { colors, fonts } from '../shared/theme';
import { CircuitIcon } from '../study/CircuitIcon';
import { MaterialGrid } from './MaterialGrid';

/** The special parts you own: the ones for every item, and those of each Circuit behind its icon. */
export function PartsBox({ owned }: { owned: Save['materials'] }) {
  const [open, setOpen] = useState<CircuitId | null>(null);
  const countOf = ({ id }: Material) => owned[id] ?? 0;
  const grid = (materials: Material[]) => (
    <MaterialGrid
      entries={materials.map((material) => ({ material, text: `× ${countOf(material)}`, dim: countOf(material) === 0 }))}
    />
  );
  const partsOf = (id: CircuitId) => MATERIALS.filter(({ circuit }) => circuit === id);

  return (
    <>
      <Panel>
        <Name>Parts for every item</Name>
        {grid(MATERIALS.filter(({ circuit }) => !circuit))}
      </Panel>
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
                <CircuitIcon id={id} size={34} />
                <Text style={[styles.count, total === 0 && styles.none]}>× {total}</Text>
              </Frame>
            </Press>
          );
        })}
      </View>
      {open && (
        <Panel highlight>
          <Name>Only from the {CIRCUITS.find(({ id }) => id === open)!.name}</Name>
          {grid(partsOf(open))}
        </Panel>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  circuit: { flex: 1 },
  box: { alignItems: 'center', gap: 4, paddingVertical: 14 },
  count: { color: colors.accent, fontFamily: fonts.bold, fontSize: 15 },
  none: { color: colors.muted },
});
