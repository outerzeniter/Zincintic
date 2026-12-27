import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { type Loadout, type OwnedItems, SLOTS } from '../../game/items/items.ts';
import { ItemSummary } from '../items/ItemSummary';
import { Note, Panel, Title } from '../shared/components';
import { Frame } from '../shared/Frame';
import { Sheet } from '../shared/Sheet';
import { colors } from '../shared/theme';

const ICON = 'M9 8V6a3 3 0 016 0v2M6 12a4 4 0 014-4h4a4 4 0 014 4v9H6zM9 21v-6h6v6M9 12h6';

/** The backpack icon, and the equipment list it opens. */
export function Backpack({ items, loadout }: { items: OwnedItems; loadout: Loadout }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open backpack"
        onPress={() => setOpen(true)}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <Frame color={colors.accent} fill={colors.accentFill} style={styles.icon}>
          <View>
            <Svg width={28} height={28} viewBox="0 0 24 24">
              <Path
                d={ICON}
                fill="none"
                stroke={colors.accent}
                strokeWidth={1.6}
                strokeLinejoin="round"
              />
            </Svg>
          </View>
        </Frame>
      </Pressable>

      <Sheet open={open} onClose={() => setOpen(false)} closeLabel="Close backpack">
        <Title>Equipment</Title>
        {SLOTS.map(({ id: slot, name }) => {
          const id = loadout[slot];
          return (
            <Panel key={slot}>
              <Note>{name}</Note>
              {id ? <ItemSummary id={id} upgrades={items[id]} /> : <Note>Nothing equipped</Note>}
            </Panel>
          );
        })}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  icon: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.45 },
});
