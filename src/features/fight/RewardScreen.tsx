import { ScrollView, StyleSheet } from 'react-native';

import { CREATURE_ART } from '../../art/creatures.ts';
import { ITEMS, NOT_UPGRADED } from '../../game/items/items.ts';
import { listMaterials } from '../../game/items/materials.ts';
import type { Reward } from '../../game/items/rewards.ts';
import type { Save } from '../../game/save/save.ts';
import type { Action } from '../../game/save/update.ts';
import { circuitById } from '../../game/world/circuits.ts';
import { CREATURES } from '../../game/world/creatures.ts';
import { useLoop } from '../../sound/useLoop';
import { AsciiArt } from '../../ui/AsciiArt';
import { Body, Button, Name, Note, Panel, Title } from '../../ui/components';
import { ItemSummary } from '../../ui/items/ItemSummary';
import { MaterialGrid } from '../../ui/items/MaterialGrid';
import { BreakTimer } from '../study/BreakTimer';

type Props = { save: Save; reward: Reward; dispatch: (action: Action) => void };

export function RewardScreen({ save, reward, dispatch }: Props) {
  const circuit = circuitById(save.circuit);
  const creature = CREATURES.find(({ id }) => id === reward.creature);
  const finished = circuit.rooms[save.room].guard === 'boss';

  useLoop('rest');

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Title>{finished ? `${circuit.name} cleared` : `Room ${save.room + 1} cleared`}</Title>
      <BreakTimer endsAt={save.breakEndsAt} />
      <Body>
        You found {reward.cogs} cogs and now have {save.cogs}. Spend them under Gear.
      </Body>
      <MaterialGrid
        entries={listMaterials(reward.materials).map(({ material, count }) => ({ material, text: `× ${count}` }))}
      />

      {reward.items.map((id) => (
        <Panel key={id} highlight>
          <Note>New item: {ITEMS[id].itemClass}</Note>
          <ItemSummary id={id} upgrades={NOT_UPGRADED} />
          <Body>{ITEMS[id].text}</Body>
          {save.loadout[ITEMS[id].slot] === id && <Note>It went straight into an empty slot.</Note>}
        </Panel>
      ))}

      {creature && (
        <Panel highlight>
          <Note>Something is watching you. It doesn't want to fight.</Note>
          <AsciiArt art={CREATURE_ART[creature.id]} style={styles.creature} />
          <Button
            label="Scan it for your codex"
            onPress={() => dispatch({ type: 'scanCreature' })}
          />
        </Panel>
      )}

      {finished && (
        <Panel>
          <Name>The Circuit powers down</Name>
          <Body>
            Its rooms lock again with stronger enemies. If there is a Circuit after this one, it is
            open now.
          </Body>
        </Panel>
      )}
      <Button label="Back to the Circuit" onPress={() => dispatch({ type: 'leaveRoom' })} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 16 },
  creature: { height: 150 },
});
