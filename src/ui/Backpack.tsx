import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { describeCard, type ItemId, itemLevel, ITEMS, type OwnedItems } from '../game/items.ts';
import { Body, Button, Placeholder, Title } from './components';
import { Frame } from './Frame';
import { colors, fonts } from './theme';

const ICON = 'M9 8V6a3 3 0 016 0v2M6 12a4 4 0 014-4h4a4 4 0 014 4v9H6zM9 21v-6h6v6M9 12h6';
const SLOT_NAMES = { weapon: 'Weapon', armor: 'Armor', tool: 'Tool' };

/** The backpack icon, and the equipment list it opens. */
export function Backpack({ items }: { items: OwnedItems }) {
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
              {(Object.keys(items) as ItemId[]).map((id) => (
                <Frame key={id} style={styles.item}>
                  <View style={styles.art}>
                    <Placeholder label="Icon" height={72} />
                  </View>
                  <View style={styles.details}>
                    <Text style={styles.slot}>{SLOT_NAMES[ITEMS[id].slot]}</Text>
                    <Text style={styles.name}>
                      {ITEMS[id].name}, level {items[id]}
                    </Text>
                    {itemLevel(id, items[id]).cards.map(({ card, count }) => (
                      <Body key={card.id}>
                        {count} × {card.name}: {describeCard(card)}
                      </Body>
                    ))}
                  </View>
                </Frame>
              ))}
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
  slot: { color: colors.muted, fontFamily: fonts.body, fontSize: 14 },
  name: { color: colors.text, fontFamily: fonts.bold, fontSize: 18 },
  footer: { paddingHorizontal: 20, paddingVertical: 12 },
});
