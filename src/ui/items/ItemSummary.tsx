import { StyleSheet, View } from 'react-native';

import { describePerk } from '../../game/fight/effects.ts';
import { effectsOf, type ItemId, ITEMS, itemStats, levelOf, maxLevel, type Upgrades } from '../../game/items/items.ts';
import { coloredText } from '../shared/coloredText';
import { Body, Name, Note } from '../shared/components';
import { EffectIcons } from './EffectIcon';
import { ItemArt } from './ItemArt';

/** An item in a few lines: its picture, level and own effect. */
export function ItemSummary({ id, upgrades }: { id: ItemId; upgrades: Upgrades }) {
  const { name } = ITEMS[id];
  const stats = itemStats(id, upgrades);
  return (
    <View style={styles.row}>
      <ItemArt id={id} maxFontSize={8} style={styles.art} />
      <View style={styles.text}>
        <Name>{name}</Name>
        <Note>
          Level {levelOf(upgrades)} of {maxLevel(id)}
        </Note>
        <EffectIcons inRow effects={effectsOf(stats)} />
        {stats.perks.map((perk) => (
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
