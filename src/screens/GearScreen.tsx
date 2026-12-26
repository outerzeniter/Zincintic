import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ITEMS, nextLevel, type Slot, SLOTS } from '../game/items.ts';
import { type Action, canUpgrade, type Save } from '../game/save.ts';
import { Body, Button, ChoiceRow, Note, Panel, Title } from '../ui/components';
import { ItemDetails, LevelCards } from '../ui/ItemDetails';

type Props = { save: Save; dispatch: (action: Action) => void };

export function GearScreen({ save, dispatch }: Props) {
  const [slot, setSlot] = useState<Slot>('weapon');
  const owned = Object.keys(save.items).filter((id) => ITEMS[id].slot === slot);
  const equipped = save.loadout[slot];
  // What is worn comes first.
  owned.sort((a, b) => Number(b === equipped) - Number(a === equipped));

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Title>Gear</Title>
      <Body>You have {save.parts} parts. Each slot holds one item, and its cards join your deck.</Body>
      <ChoiceRow label="Slot" options={SLOTS} selected={slot} onSelect={setSlot} />
      {owned.length === 0 && <Body>You haven't found anything for this slot yet.</Body>}
      {owned.map((id) => {
        const level = save.items[id];
        const next = nextLevel(id, level);
        const worn = id === equipped;
        return (
          <Panel key={id} highlight={worn}>
            <Note>
              {ITEMS[id].itemClass}
              {worn && ', equipped'}
            </Note>
            <ItemDetails id={id} level={level} />
            {next ? (
              <>
                <Note>At level {level + 1}</Note>
                <LevelCards level={next} />
              </>
            ) : (
              <Note>Fully upgraded</Note>
            )}
            <View style={styles.actions}>
              {next && (
                <Button
                  small
                  label={`Upgrade for ${next.cost} parts`}
                  disabled={!canUpgrade(save, id)}
                  onPress={() => dispatch({ type: 'upgrade', item: id })}
                />
              )}
              {!worn && (
                <Button
                  small
                  kind="secondary"
                  label="Equip"
                  accessibilityLabel={`Equip ${ITEMS[id].name}`}
                  onPress={() => dispatch({ type: 'equip', item: id })}
                />
              )}
              {worn && slot !== 'weapon' && (
                <Button
                  small
                  kind="secondary"
                  label="Take off"
                  accessibilityLabel={`Take off ${ITEMS[id].name}`}
                  onPress={() => dispatch({ type: 'unequip', item: id })}
                />
              )}
            </View>
          </Panel>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 14 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
