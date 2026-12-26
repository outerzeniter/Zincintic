import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { CREATURE_ART } from '../art/creatures.ts';
import { ENEMY_ART } from '../art/enemies.ts';
import { circuitById } from '../game/circuits.ts';
import { CREATURES } from '../game/creatures.ts';
import { ENEMIES } from '../game/enemies.ts';
import { type Item, ITEMS } from '../game/items.ts';
import type { Save } from '../game/save.ts';
import { AsciiArt } from '../ui/AsciiArt';
import { Body, ChoiceRow, Heading, Name, Note, Panel, Title } from '../ui/components';

const PAGES = [
  { id: 'weapons', name: 'Weapons' },
  { id: 'armor', name: 'Armor' },
  { id: 'tools', name: 'Tools' },
  { id: 'creatures', name: 'Creatures' },
  { id: 'enemies', name: 'Enemies' },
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
  const found = items.filter(({ id }) => id in save.items).length;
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
            .map(({ id, name }) =>
              id in save.items ? (
                <Body key={id}>
                  {name}, level {save.items[id]}
                </Body>
              ) : (
                <Note key={id}>? Not found</Note>
              ),
            )}
        </Panel>
      ))}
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
      {known.map(({ id, name, health, moves }) => (
        <Panel key={id}>
          <AsciiArt art={ENEMY_ART[id]} style={styles.enemy} />
          <Heading>{name}</Heading>
          <Body>{health} health</Body>
          <Note>Moves: {[...new Set(moves.map((move) => move.name))].join(', ')}</Note>
        </Panel>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 14 },
  creature: { height: 130 },
  enemy: { height: 190 },
});
