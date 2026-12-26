import { ScrollView, StyleSheet, Text } from 'react-native';

import { type ItemId, itemLevel, ITEMS, nextLevel, type OwnedItems } from '../game/items.ts';
import { Body, Button, Panel, Placeholder, Title } from '../ui/components';
import { colors, fonts } from '../ui/theme';

type Props = {
  room: number;
  parts: number;
  items: OwnedItems;
  onUpgrade: (item: ItemId) => void;
  onNextRoom: () => void;
};

export function UpgradeScreen({ room, parts, items, onUpgrade, onNextRoom }: Props) {
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Title>Room {room} cleared</Title>
      <Body>You have {parts} parts.</Body>
      {(Object.keys(items) as ItemId[]).map((id) => {
        const level = items[id];
        const next = nextLevel(id, level);
        return (
          <Panel key={id}>
            <Placeholder label={`${ITEMS[id].name} icon`} height={64} />
            <Text style={styles.name}>
              {ITEMS[id].name}, level {level}
            </Text>
            <Body>Now: {describeLevel(itemLevel(id, level))}</Body>
            {next && (
              <>
                <Body>Next: {describeLevel(next)}</Body>
                <Button
                  label={`Upgrade for ${next.cost} parts`}
                  disabled={parts < next.cost}
                  onPress={() => onUpgrade(id)}
                />
              </>
            )}
          </Panel>
        );
      })}
      <Button label="Go to the next door" kind="secondary" onPress={onNextRoom} />
    </ScrollView>
  );
}

function describeLevel(level: ReturnType<typeof itemLevel>) {
  return level.cards
    .map(({ card, count }) => {
      const effect = card.damage
        ? `${card.damage} damage`
        : card.block
          ? `${card.block} block`
          : `draw ${card.draw}`;
      return `${count} × ${card.name} (${effect})`;
    })
    .join(', ');
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 16 },
  name: { color: colors.text, fontFamily: fonts.bold, fontSize: 18 },
});
