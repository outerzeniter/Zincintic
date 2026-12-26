import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { type Loadout, type OwnedItems, SLOTS } from '../game/items.ts';
import { Button, Note, Placeholder, Title } from './components';
import { Frame } from './Frame';
import { ItemDetails } from './ItemDetails';
import { colors } from './theme';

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

      <Modal visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
        <SafeAreaProvider>
          <SafeAreaView style={styles.sheet}>
            <ScrollView contentContainerStyle={styles.content}>
              <Title>Equipment</Title>
              {SLOTS.map(({ id: slot, name }) => {
                const id = loadout[slot];
                return (
                  <Frame key={slot} glitching={false} style={styles.item}>
                    <View style={styles.art}>
                      <Placeholder label={id ? 'Icon' : 'Empty'} height={72} />
                    </View>
                    <View style={styles.details}>
                      <Note>{name}</Note>
                      {id ? <ItemDetails id={id} level={items[id]} /> : <Note>Nothing equipped</Note>}
                    </View>
                  </Frame>
                );
              })}
            </ScrollView>
            <View style={styles.footer}>
              <Button label="Close backpack" onPress={() => setOpen(false)} />
            </View>
          </SafeAreaView>
        </SafeAreaProvider>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  icon: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.45 },
  sheet: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 14 },
  item: { flexDirection: 'row', gap: 14, padding: 16 },
  art: { width: 72 },
  details: { flex: 1, gap: 2 },
  footer: { paddingHorizontal: 20, paddingVertical: 12 },
});
