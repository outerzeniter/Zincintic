import { StyleSheet, View } from 'react-native';

import { describePerk } from '../game/effects.ts';
import { type ItemId, ITEMS, itemStats, levelOf, maxLevel, type Upgrades } from '../game/items.ts';
import { coloredText } from './coloredText';
import { Body, Name, Note } from './components';
import { ItemArt } from './ItemArt';

/** An item in a few lines: its picture, level and own effect. */
export function ItemSummary({ id, upgrades }: { id: ItemId; upgrades: Upgrades }) {
  const { name } = ITEMS[id];
  const { perks } = itemStats(id, upgrades);
  return (
    <View style={styles.row}>
      <ItemArt id={id} maxFontSize={8} style={styles.art} />
      <View style={styles.text}>
        <Name>{name}</Name>
        <Note>
          Level {levelOf(upgrades)} of {maxLevel(id)}
        </Note>
        {perks.map((perk) => (
          <Body key={perk.name}>{coloredText(describePerk(perk))}</Body>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  art: { width: 80, height: 80 },
  text: { flex: 1, gap: 2 },
});
