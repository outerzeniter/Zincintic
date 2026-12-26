import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { CREATURE_ART } from '../art/creatures.ts';
import { ENEMY_ART } from '../art/enemies.ts';
import { circuitById } from '../game/circuits.ts';
import { CREATURES } from '../game/creatures.ts';
import { ENEMIES } from '../game/enemies.ts';
import { type Item, type ItemId, ITEMS } from '../game/items.ts';
import type { Save } from '../game/save.ts';
import { STATUSES } from '../game/statuses.ts';
import { ENEMY_TYPES, typeById } from '../game/types.ts';
import { AsciiArt } from '../ui/AsciiArt';
import { Body, Button, ChoiceRow, Heading, Name, Note, Panel, Title } from '../ui/components';
import { ItemPage } from '../ui/ItemPage';
import { Reactions } from '../ui/Reactions';
import { Sheet } from '../ui/Sheet';

const PAGES = [
  { id: 'weapons', name: 'Weapons' },
  { id: 'armor', name: 'Armor' },
  { id: 'tools', name: 'Tools' },
  { id: 'creatures', name: 'Creatures' },
  { id: 'enemies', name: 'Enemies' },
  { id: 'synthesis', name: 'Synthesis' },
] as const;

type Page = (typeof PAGES)[number]['id'];

export function CodexScreen({ save }: { save: Save }) {
  const [page, setPage] = useState<Page>('weapons');

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Title>Codex</Title>
      <ChoiceRow label="Codex page" options={[...PAGES]} selected={page} onSelect={setPage} />
      {page === 'creatures' ? (
        <Creatures found={save.creatures} />
      ) : page === 'enemies' ? (
        <Enemies beaten={save.beaten} />
      ) : page === 'synthesis' ? (
        <Synthesis />
      ) : (
        <Items items={Object.values(ITEMS).filter((item) => pageOf(item) === page)} save={save} />
      )}
    </ScrollView>
  );
}

function pageOf({ slot }: Item): Page {
  if (slot === 'weapon') return 'weapons';
  return slot === 'tool' ? 'tools' : 'armor';
}

function Items({ items, save }: { items: Item[]; save: Save }) {
  const classes = [...new Set(items.map(({ itemClass }) => itemClass))];
  const [viewed, setViewed] = useState<ItemId | null>(null);
  // Items used up in a merge still count as found.
  const isFound = (id: ItemId) => id in save.items || save.merged.includes(id);
  const found = items.filter(({ id }) => isFound(id)).length;
  return (
    <>
      <Note>
        Found {found} of {items.length}
      </Note>
      {classes.map((itemClass) => (
        <Panel key={itemClass}>
          <Name>{itemClass}</Name>
          {items
            .filter((item) => item.itemClass === itemClass)
            .map(({ id, name, from }) =>
              isFound(id) ? (
                <Button key={id} small kind="secondary" label={name} onPress={() => setViewed(id)} />
              ) : (
                <Note key={id}>{from ? '? Made by merging two items' : '? Not found'}</Note>
              ),
            )}
        </Panel>
      ))}
      <Sheet open={viewed !== null} onClose={() => setViewed(null)} closeLabel="Back to the Codex">
        {viewed && <ItemPage id={viewed} save={save} />}
      </Sheet>
    </>
  );
}

function Creatures({ found }: { found: string[] }) {
  return (
    <>
      <Note>
        Scanned {found.length} of {CREATURES.length}
      </Note>
      {CREATURES.map(({ id, name, circuit, note }) => (
        <Panel key={id}>
          {found.includes(id) ? (
            <>
              <AsciiArt art={CREATURE_ART[id]} style={styles.creature} />
              <Name>{name}</Name>
              <Body>{note}</Body>
            </>
          ) : (
            <Name>?</Name>
          )}
          <Note>Lives in the {circuitById(circuit).name}</Note>
        </Panel>
      ))}
    </>
  );
}

function Enemies({ beaten }: { beaten: string[] }) {
  const enemies = Object.values(ENEMIES);
  const known = enemies.filter(({ id }) => beaten.includes(id));
  return (
    <>
      <Note>
        Beaten {known.length} of {enemies.length}
      </Note>
      {known.length === 0 && <Body>Enemies appear here once you beat them.</Body>}
      {known.map(({ id, name, type, health, moves }) => (
        <Panel key={id}>
          <AsciiArt art={ENEMY_ART[id]} style={styles.enemy} />
          <Heading>{name}</Heading>
          <Body>
            {typeById(type).name}, {health} health
          </Body>
          <Note>Moves: {[...new Set(moves.map((move) => move.name))].join(', ')}</Note>
        </Panel>
      ))}
    </>
  );
}

function Synthesis() {
  return (
    <>
      <Heading>Enemy types</Heading>
      {ENEMY_TYPES.map(({ id, name, text, weakTo, immune }) => (
        <Panel key={id}>
          <Name>{name}</Name>
          <Body>{text}</Body>
          <Note>
            {STATUSES[weakTo].name} counts double on it. {STATUSES[immune].name} does nothing.
          </Note>
        </Panel>
      ))}
      <Heading>When statuses meet</Heading>
      <Reactions />
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 14 },
  creature: { height: 130 },
  enemy: { height: 190 },
});
