import { StyleSheet, View } from 'react-native';

import { describePerk, keywords, type Reach } from '../../game/fight/effects.ts';
import { isAttack } from '../../game/fight/fight.ts';
import {
  effectsOf, EVOLVED_ITEMS, type ItemId, ITEMS, itemStats, levelOf, maxLevel, MERGE_COST, MERGE_LEVEL,
  NOT_UPGRADED, upgradeChanges, type UpgradeKind, type Upgrades,
} from '../../game/items/items.ts';
import { listMaterials, upgradeCost } from '../../game/items/materials.ts';
import { canMerge, canUpgrade, type Save } from '../../game/save/save.ts';
import type { Action } from '../../game/save/update.ts';
import { coloredText } from '../../ui/coloredText';
import { Body, Button, Heading, Name, Note, Panel, Title } from '../../ui/components';
import { EffectIcon, EffectIcons } from '../../ui/items/EffectIcon';
import { GameCard } from '../../ui/items/GameCard';
import { ItemArt } from '../../ui/items/ItemArt';
import { MaterialGrid } from '../../ui/items/MaterialGrid';

const UPGRADES: { kind: UpgradeKind; name: string; text: string }[] = [
  { kind: 'enhance', name: 'Enhance', text: 'Makes everything it does stronger.' },
  { kind: 'add', name: 'Add', text: 'Gives it something new.' },
];

const REACH_TEXT: Record<Reach, string> = {
  close: 'Melee: hits enemies on the 8 tiles around you, for a quarter more damage. That is already counted.',
  long: 'Long melee: hits enemies up to 2 tiles away.',
  far: 'Ranged: hits any enemy you can see, unless a solid prop stands in between.',
};

type Props = {
  id: ItemId;
  save: Save;
  /** Leave out to only look at the item. */
  dispatch?: (action: Action) => void;
  /** Called with the new item after a merge. */
  onMerge?: (into: ItemId) => void;
};

/** Everything there is to know about one item: what it does, why, and what it can become. */
export function ItemPage({ id, save, dispatch, onMerge }: Props) {
  const item = ITEMS[id];
  const upgrades = save.items[id] ?? NOT_UPGRADED;
  const stats = itemStats(id, upgrades);
  const words = keywords(effectsOf(stats));
  const attack = stats.cards.map(({ card }) => card).find((card) => card.reach && isAttack(card));
  const evolutions = EVOLVED_ITEMS.filter(({ from }) => from!.includes(id));

  return (
    <>
      <ItemArt id={id} maxFontSize={18} style={styles.art} />
      <Title>{item.name}</Title>
      <Note>
        {item.itemClass}, level {levelOf(upgrades)} of {maxLevel(id)}
        {item.from && `. Evolved from ${item.from.map((part) => ITEMS[part].name).join(' and ')}`}
      </Note>
      <Body>{item.text}</Body>
      {dispatch && <Wear id={id} save={save} dispatch={dispatch} />}

      <Heading>Its own effect</Heading>
      {stats.perks.map((perk) => (
        <Panel key={perk.name} highlight>
          <Name>{perk.name}</Name>
          <EffectIcons inRow effects={perk.effects} size={18} />
          <Body>{coloredText(describePerk(perk))}</Body>
        </Panel>
      ))}
      {stats.health > 0 && <Body>You also have {stats.health} more health while you wear it.</Body>}

      <Heading>Cards it gives you</Heading>
      <View style={styles.cards}>
        {stats.cards.map(({ card, count }) => (
          <GameCard key={card.id} card={card} count={count} />
        ))}
      </View>

      {attack && <Body>{REACH_TEXT[attack.reach!]}</Body>}

      {words.length > 0 && (
        <>
          <Heading>What the words mean</Heading>
          <Panel>
            {words.map(({ type, name, help }) => (
              <View key={name}>
                <View style={styles.word}>
                  <EffectIcon type={type} size={18} />
                  <Name>{coloredText(name)}</Name>
                </View>
                <Note>{coloredText(help)}</Note>
              </View>
            ))}
          </Panel>
        </>
      )}

      {dispatch && <Upgrade id={id} upgrades={upgrades} save={save} dispatch={dispatch} />}
      {evolutions.map(({ id: into }) => (
        <Evolution key={into} into={into} save={save} dispatch={dispatch} onMerge={onMerge} />
      ))}
    </>
  );
}

/** Puts the item on or takes it off. A weapon can only be swapped for another one. */
function Wear({ id, save, dispatch }: Required<Omit<Props, 'onMerge'>>) {
  const { slot } = ITEMS[id];
  const current = save.loadout[slot];
  if (current !== id) {
    return (
      <>
        <Button label="Equip" onPress={() => dispatch({ type: 'equip', item: id })} />
        {current && <Note>It takes the place of {ITEMS[current].name}.</Note>}
      </>
    );
  }
  return slot === 'weapon' ? (
    <Name>Equipped</Name>
  ) : (
    <Button kind="secondary" label="Take off" onPress={() => dispatch({ type: 'unequip', item: id })} />
  );
}

type UpgradeProps = Required<Omit<Props, 'onMerge'>> & { upgrades: Upgrades };

function Upgrade({ id, upgrades, save, dispatch }: UpgradeProps) {
  const options = UPGRADES.map((option) => ({
    ...option,
    changes: upgradeChanges(id, upgrades, option.kind),
    cost: upgradeCost(id, upgrades, option.kind),
  })).filter(({ changes }) => changes.length > 0);

  return (
    <>
      <Heading>Upgrade</Heading>
      <Body>
        {options.length === 0
          ? 'Fully upgraded.'
          : `Pick one. You have ${save.cogs} cogs. Each upgrade costs more than the last.`}
      </Body>
      {options.map(({ kind, name, text, changes, cost }) => (
        <Panel key={kind}>
          <Name>{name}</Name>
          <Note>{text}</Note>
          {changes.map((change) => (
            <Body key={change.name}>
              {change.name}: {change.before && coloredText(`${change.before} → `)}
              {coloredText(change.after)}
            </Body>
          ))}
          <MaterialGrid
            entries={listMaterials(cost.materials).map(({ material, count }) => {
              const owned = save.materials[material.id] ?? 0;
              return { material, text: `${owned} of ${count}`, dim: owned < count };
            })}
          />
          <Button
            small
            sound="upgrade"
            label={`${name} for ${cost.cogs} cogs`}
            disabled={!canUpgrade(save, id, kind)}
            onPress={() => dispatch({ type: 'upgrade', item: id, kind })}
          />
        </Panel>
      ))}
    </>
  );
}

type EvolutionProps = Pick<Props, 'save' | 'dispatch' | 'onMerge'> & { into: ItemId };

function Evolution({ into, save, dispatch, onMerge }: EvolutionProps) {
  const { name, from, perk } = ITEMS[into];
  return (
    <>
      <Heading>Evolution</Heading>
      <Panel highlight={canMerge(save, into)}>
        <ItemArt id={into} maxFontSize={12} style={styles.evolution} />
        <Name>{name}</Name>
        <Body>{coloredText(describePerk(perk))}</Body>
        <Note>
          Merge both items at level {MERGE_LEVEL} or higher, for {MERGE_COST} cogs. They are used up.
        </Note>
        {from!.map((part) => (
          <Body key={part}>
            {ITEMS[part].name}: {save.items[part] ? `level ${levelOf(save.items[part])}` : 'not found yet'}
          </Body>
        ))}
        {into in save.items && <Note>You already have {name}, with its upgrades.</Note>}
        {dispatch && !(into in save.items) && (
          <Button
            small
            sound="upgrade"
            label={`Merge into ${name}`}
            disabled={!canMerge(save, into)}
            onPress={() => {
              dispatch({ type: 'merge', into });
              onMerge?.(into);
            }}
          />
        )}
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  word: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  art: { height: 150 },
  evolution: { height: 120 },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
