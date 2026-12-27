import { StyleSheet, View } from 'react-native';

import { MATERIAL_ART } from '../../art/materials.ts';
import { MATERIALS } from '../../game/items/materials.ts';
import type { Save } from '../../game/save/save.ts';
import { circuitById } from '../../game/world/circuits.ts';
import { AsciiArt } from '../../ui/AsciiArt';
import { Body, Name, Note, Panel } from '../../ui/components';

export function PartsPage({ save }: { save: Save }) {
  return (
    <>
      <Note>
        Enhancing an item uses wire, and adding to it uses capacitors. From level 3, upgrades also
        need a part from the Circuit where the item was found.
      </Note>
      {MATERIALS.map(({ id, name, text, circuit, usedFor }) => (
        <Panel key={id}>
          <View style={styles.part}>
            <AsciiArt art={MATERIAL_ART[id]} maxFontSize={12} style={styles.partArt} />
            <View style={styles.partText}>
              <Name>{name}</Name>
              <Body>{text}</Body>
              <Note>
                {circuit ? `Only in the ${circuitById(circuit).name}` : 'In every Circuit'}. Used to{' '}
                {usedFor === 'enhance' ? 'enhance' : 'add to'} items. You have {save.materials[id] ?? 0}.
              </Note>
            </View>
          </View>
        </Panel>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  part: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  partArt: { width: 90, height: 70 },
  partText: { flex: 1, gap: 2 },
});
