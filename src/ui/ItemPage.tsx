import { StyleSheet, View } from 'react-native';

import { describePerk, keywords } from '../game/effects.ts';
import {
  effectsOf, EVOLVED_ITEMS, type ItemId, ITEMS, itemStats, levelOf, maxLevel, MERGE_COST, MERGE_LEVEL,
  NOT_UPGRADED, upgradeChanges, upgradeCost, type UpgradeKind, type Upgrades,
} from '../game/items.ts';
import { type Action, canMerge, canUpgrade, type Save } from '../game/save.ts';
import { Body, Button, Heading, Name, Note, Panel, Title } from './components';
import { GameCard } from './GameCard';
import { ItemArt } from './ItemArt';

const UPGRADES: { kind: UpgradeKind; name: string; text: string }[] = [
  { kind: 'enhance', name: 'Enhance', text: 'Makes everything it does stronger.' },
  { kind: 'add', name: 'Add', text: 'Gives it something new.' },
];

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

      <Heading>Its own effect</Heading>
      {stats.perks.map((perk) => (
        <Panel key={perk.name} highlight>
          <Name>{perk.name}</Name>
          <Body>{describePerk(perk)}</Body>
        </Panel>
      ))}
      {stats.health > 0 && <Body>You also have {stats.health} more health while you wear it.</Body>}

      <Heading>Cards it gives you</Heading>
      <View style={styles.cards}>
        {stats.cards.map(({ card, count }) => (
          <GameCard key={card.id} card={card} count={count} />
        ))}
      </View>

      {words.length > 0 && (
        <>
          <Heading>What the words mean</Heading>
          <Panel>
            {words.map(({ name, help }) => (
              <View key={name}>
                <Name>{name}</Name>
                <Note>{help}</Note>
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

type UpgradeProps = Required<Omit<Props, 'onMerge'>> & { upgrades: Upgrades };

function Upgrade({ id, upgrades, save, dispatch }: UpgradeProps) {
  const cost = upgradeCost(upgrades);
  const options = UPGRADES.map((option) => ({
    ...option,
    changes: upgradeChanges(id, upgrades, option.kind),
  })).filter(({ changes }) => changes.length > 0);

  return (
    <>
      <Heading>Upgrade</Heading>
      <Body>
        {options.length === 0
          ? 'Fully upgraded.'
          : `Pick one for ${cost} parts. You have ${save.parts}. Each upgrade costs 10 more than the last.`}
      </Body>
      {options.map(({ kind, name, text, changes }) => (
        <Panel key={kind}>
          <Name>{name}</Name>
          <Note>{text}</Note>
          {changes.map((change) => (
            <Body key={change.name}>
              {change.name}: {change.before && `${change.before} → `}
              {change.after}
            </Body>
          ))}
          <Button
            small
            label={`${name} for ${cost} parts`}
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
        <Body>{describePerk(perk)}</Body>
        <Note>
          Merge both items at level {MERGE_LEVEL} or higher, for {MERGE_COST} parts. They are used up.
        </Note>
        {from!.map((part) => (
          <Body key={part}>
            {ITEMS[part].name}: {save.items[part] ? `level ${levelOf(save.items[part])}` : 'not found yet'}
          </Body>
        ))}
        {dispatch && (
          <Button
            small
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
  art: { height: 150 },
  evolution: { height: 120 },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
