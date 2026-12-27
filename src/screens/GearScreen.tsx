import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { EVOLVED_ITEMS, type ItemId, ITEMS, type Slot, SLOTS } from '../game/items/items.ts';
import { MATERIALS } from '../game/items/materials.ts';
import { canMerge, canUpgradeAny, type Save } from '../game/save/save.ts';
import type { Action } from '../game/save/update.ts';
import { ItemPage } from '../ui/items/ItemPage';
import { ItemSummary } from '../ui/items/ItemSummary';
import { MaterialGrid } from '../ui/items/MaterialGrid';
import { Body, Button, ChoiceRow, Note, Panel, Title } from '../ui/shared/components';
import { Sheet } from '../ui/shared/Sheet';

type Props = { save: Save; dispatch: (action: Action) => void };

export function GearScreen({ save, dispatch }: Props) {
  const [slot, setSlot] = useState<Slot>('weapon');
  const [viewed, setViewed] = useState<ItemId | null>(null);
  const owned = Object.keys(save.items).filter((id) => ITEMS[id].slot === slot);
  const equipped = save.loadout[slot];
  // What is worn comes first.
  owned.sort((a, b) => Number(b === equipped) - Number(a === equipped));

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Title>Gear</Title>
      <Body>You have {save.parts} parts. Each slot holds one item, and its cards join your deck.</Body>
      <MaterialGrid
        entries={MATERIALS.filter(({ id, circuit }) => !circuit || save.materials[id]).map((material) => {
          const count = save.materials[material.id] ?? 0;
          return { material, text: `× ${count}`, dim: count === 0 };
        })}
      />
      <ChoiceRow label="Slot" options={SLOTS} selected={slot} onSelect={setSlot} />
      {owned.length === 0 && <Body>You haven't found anything for this slot yet.</Body>}
      {owned.map((id) => {
        const { name, itemClass } = ITEMS[id];
        const worn = id === equipped;
        return (
          <Panel key={id} highlight={worn}>
            <Note>
              {itemClass}
              {worn && ', equipped'}
              {describeChance(save, id)}
            </Note>
            <ItemSummary id={id} upgrades={save.items[id]} />
            <View style={styles.actions}>
              <Button
                small
                label="Details and upgrades"
                accessibilityLabel={`${name} details and upgrades`}
                onPress={() => setViewed(id)}
              />
              {!worn && (
                <Button
                  small
                  kind="secondary"
                  label="Equip"
                  accessibilityLabel={`Equip ${name}`}
                  onPress={() => dispatch({ type: 'equip', item: id })}
                />
              )}
              {worn && slot !== 'weapon' && (
                <Button
                  small
                  kind="secondary"
                  label="Take off"
                  accessibilityLabel={`Take off ${name}`}
                  onPress={() => dispatch({ type: 'unequip', item: id })}
                />
              )}
            </View>
          </Panel>
        );
      })}
      <Sheet
        // A merge shows the new item from the top.
        key={viewed}
        open={viewed !== null}
        onClose={() => setViewed(null)}
        closeLabel="Back to Gear"
      >
        {viewed && <ItemPage id={viewed} save={save} dispatch={dispatch} onMerge={setViewed} />}
      </Sheet>
    </ScrollView>
  );
}

function describeChance(save: Save, id: ItemId) {
  if (EVOLVED_ITEMS.some((item) => item.from!.includes(id) && canMerge(save, item.id))) {
    return ', ready to merge';
  }
  return canUpgradeAny(save, id) ? ', can be upgraded' : '';
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 14 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
