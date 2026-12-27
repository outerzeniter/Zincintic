import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { CREATURE_ART } from '../art/creatures.ts';
import { ENEMY_ART } from '../art/enemies/index.ts';
import { CLASS_ART } from '../art/items/index.ts';
import { MATERIAL_ART } from '../art/materials.ts';
import { describeMove, ENEMIES, type Enemy } from '../game/fight/enemies.ts';
import { ENEMY_TYPES, typeById } from '../game/fight/enemyTypes.ts';
import { roleById, ROLES } from '../game/fight/roles.ts';
import { STATUSES } from '../game/fight/statuses.ts';
import { type Item, type ItemId, ITEMS } from '../game/items/items.ts';
import { MATERIALS } from '../game/items/materials.ts';
import { type Save, SECTION_PAGES } from '../game/save/save.ts';
import type { Action } from '../game/save/update.ts';
import { CIRCUITS, circuitById } from '../game/world/circuits.ts';
import { type Creature, CREATURES } from '../game/world/creatures.ts';
import { useFirstVisit } from '../hooks/useFirstVisit';
import { Reactions } from '../ui/fight/Reactions';
import { isWide, ItemArt } from '../ui/items/ItemArt';
import { ItemPage } from '../ui/items/ItemPage';
import { AsciiArt } from '../ui/shared/AsciiArt';
import { coloredText } from '../ui/shared/coloredText';
import { Body, ChoiceRow, Heading, Name, Note, Panel, Title } from '../ui/shared/components';
import { DropDown } from '../ui/shared/DropDown';
import { Sheet } from '../ui/shared/Sheet';
import { TileGrid, UnknownPicture } from '../ui/shared/TileGrid';
import { CircuitIcon } from '../ui/study/CircuitIcon';

const PAGES = [
  { id: 'weapons', name: 'Weapons' },
  { id: 'armor', name: 'Armor' },
  { id: 'tools', name: 'Tools' },
  { id: 'parts', name: 'Parts' },
  { id: 'creatures', name: 'Creatures' },
  { id: 'enemies', name: 'Enemies' },
  { id: 'synthesis', name: 'Synthesis' },
] as const;

type Page = (typeof PAGES)[number]['id'];

type Props = { save: Save; dispatch: (action: Action) => void };

export function CodexScreen({ save, dispatch }: Props) {
  const [page, setPage] = useState<Page>('weapons');
  const firstOpens = useFirstVisit(SECTION_PAGES.find((id) => id === `codex ${page}`), save, dispatch);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Title>Codex</Title>
      <ChoiceRow label="Codex page" options={[...PAGES]} selected={page} onSelect={setPage} />
      {page === 'creatures' ? (
        <Creatures found={save.creatures} startsOpen={firstOpens} />
      ) : page === 'enemies' ? (
        <Enemies beaten={save.beaten} startsOpen={firstOpens} />
      ) : page === 'parts' ? (
        <Parts save={save} />
      ) : page === 'synthesis' ? (
        <Synthesis />
      ) : (
        // The key closes the sections again when another page is opened.
        <Items
          key={page}
          items={Object.values(ITEMS).filter((item) => pageOf(item) === page)}
          save={save}
          startsOpen={firstOpens}
        />
      )}
    </ScrollView>
  );
}

function pageOf({ slot }: Item): Page {
  if (slot === 'weapon') return 'weapons';
  return slot === 'tool' ? 'tools' : 'armor';
}

function Items({ items, save, startsOpen }: { items: Item[]; save: Save; startsOpen: boolean }) {
  const classes = [...new Set(items.map(({ itemClass }) => itemClass))];
  const [viewed, setViewed] = useState<ItemId | null>(null);
  // Items used up in a merge still count as found.
  const isFound = ({ id }: Item) => id in save.items || save.merged.includes(id);
  return (
    <>
      <Note>
        Found {items.filter(isFound).length} of {items.length}.
      </Note>
      {classes.map((itemClass, index) => {
        const members = items.filter((item) => item.itemClass === itemClass);
        return (
          <DropDown
            key={itemClass}
            title={itemClass}
            note={`${members.filter(isFound).length} of ${members.length}`}
            icon={<AsciiArt art={CLASS_ART[itemClass].picture} maxFontSize={6} style={styles.icon} />}
            startsOpen={startsOpen && index === 0}
          >
            <TileGrid
              tiles={members.map((item) =>
                isFound(item)
                  ? {
                      id: item.id,
                      name: item.name,
                      wide: isWide(item.id),
                      picture: <ItemArt id={item.id} animated={false} maxFontSize={9} style={styles.tile} />,
                      onPress: () => setViewed(item.id),
                    }
                  : {
                      id: item.id,
                      name: item.from ? 'Made by merging' : 'Not found',
                      picture: <UnknownPicture />,
                    },
              )}
            />
          </DropDown>
        );
      })}
      <Sheet open={viewed !== null} onClose={() => setViewed(null)} closeLabel="Back to the Codex">
        {viewed && <ItemPage id={viewed} save={save} />}
      </Sheet>
    </>
  );
}

function Parts({ save }: { save: Save }) {
  return (
    <>
      <Note>
        Enhancing an item uses wire, and adding to it uses capacitors. From level 3, upgrades also
        need a part from the Circuit where the item was found.
      </Note>
      {MATERIALS.map(({ id, name, text, circuit, usedFor }) => (
        <Panel key={id}>
          <View style={styles.part}>
            <AsciiArt art={MATERIAL_ART[id]} maxFontSize={12} style={styles.partArt} />
            <View style={styles.partText}>
              <Name>{name}</Name>
              <Body>{text}</Body>
              <Note>
                {circuit ? `Only in the ${circuitById(circuit).name}` : 'In every Circuit'}. Used to{' '}
                {usedFor === 'enhance' ? 'enhance' : 'add to'} items. You have {save.materials[id] ?? 0}.
              </Note>
            </View>
          </View>
        </Panel>
      ))}
    </>
  );
}

function Creatures({ found, startsOpen }: { found: string[]; startsOpen: boolean }) {
  const [viewed, setViewed] = useState<Creature | null>(null);
  return (
    <>
      <Note>
        Scanned {found.length} of {CREATURES.length}
      </Note>
      {CIRCUITS.map((circuit, index) => {
        const members = CREATURES.filter((creature) => creature.circuit === circuit.id);
        return (
          <DropDown
            key={circuit.id}
            title={circuit.name}
            icon={<CircuitIcon id={circuit.id} size={30} />}
            note={`${members.filter(({ id }) => found.includes(id)).length} of ${members.length}`}
            startsOpen={startsOpen && index === 0}
          >
            <TileGrid
              tiles={members.map((creature) =>
                found.includes(creature.id)
                  ? {
                      id: creature.id,
                      name: creature.name,
                      picture: <AsciiArt art={CREATURE_ART[creature.id]} maxFontSize={9} style={styles.tile} />,
                      onPress: () => setViewed(creature),
                    }
                  : { id: creature.id, name: 'Not scanned', picture: <UnknownPicture /> },
              )}
            />
          </DropDown>
        );
      })}
      <Sheet open={viewed !== null} onClose={() => setViewed(null)} closeLabel="Back to the Codex">
        {viewed && (
          <>
            <AsciiArt art={CREATURE_ART[viewed.id]} maxFontSize={18} style={styles.large} />
            <Title>{viewed.name}</Title>
            <Body>{viewed.note}</Body>
            <Note>Lives in the {circuitById(viewed.circuit).name}</Note>
          </>
        )}
      </Sheet>
    </>
  );
}

const ENEMY_GROUPS: { id: string; name: string; has: (enemy: Enemy) => boolean }[] = [
  ...ENEMY_TYPES.map(({ id, name }) => ({ id, name, has: ({ type, rank }: Enemy) => type === id && !rank })),
  { id: 'mini', name: 'Mini-bosses', has: ({ rank }) => rank === 'mini' },
  { id: 'boss', name: 'Bosses', has: ({ rank }) => rank === 'boss' },
];

function Enemies({ beaten, startsOpen }: { beaten: string[]; startsOpen: boolean }) {
  const [viewed, setViewed] = useState<Enemy | null>(null);
  const enemies = Object.values(ENEMIES);
  return (
    <>
      <Note>
        Beaten {enemies.filter(({ id }) => beaten.includes(id)).length} of {enemies.length}
      </Note>
      {ENEMY_GROUPS.map(({ id, name, has }, index) => {
        const members = enemies.filter(has);
        return (
          <DropDown
            key={id}
            title={name}
            note={`${members.filter((enemy) => beaten.includes(enemy.id)).length} of ${members.length}`}
            startsOpen={startsOpen && index === 0}
          >
            <TileGrid
              tiles={members.map((enemy) =>
                beaten.includes(enemy.id)
                  ? {
                      id: enemy.id,
                      name: enemy.name,
                      picture: <AsciiArt art={ENEMY_ART[enemy.id]} animated={false} maxFontSize={8} style={styles.tile} />,
                      onPress: () => setViewed(enemy),
                    }
                  : { id: enemy.id, name: 'Not beaten', picture: <UnknownPicture /> },
              )}
            />
          </DropDown>
        );
      })}
      <Sheet open={viewed !== null} onClose={() => setViewed(null)} closeLabel="Back to the Codex">
        {viewed && (
          <>
            <AsciiArt art={ENEMY_ART[viewed.id]} style={styles.large} />
            <Title>{viewed.name}</Title>
            <Body>
              {roleById(viewed.role).name}, {typeById(viewed.type).name}, {viewed.health} health.
            </Body>
            <Body>{roleById(viewed.role).text}</Body>
            <Body>{coloredText(typeById(viewed.type).text)}</Body>
            <Heading>Moves</Heading>
            {viewed.moves.map((move) => (
              <Body key={move.name}>{describeMove(move)}</Body>
            ))}
            {viewed.rage && (
              <>
                <Heading>Below half health</Heading>
                {viewed.rage.map((move) => (
                  <Body key={move.name}>{describeMove(move)}</Body>
                ))}
              </>
            )}
          </>
        )}
      </Sheet>
    </>
  );
}

function Synthesis() {
  return (
    <>
      <Heading>Enemy roles</Heading>
      {ROLES.map(({ id, name, text }) => (
        <Panel key={id}>
          <Name>{name}</Name>
          <Body>{text}</Body>
        </Panel>
      ))}
      <Heading>Enemy types</Heading>
      {ENEMY_TYPES.map(({ id, name, text, weakTo, immune }) => (
        <Panel key={id}>
          <Name>{name}</Name>
          <Body>{coloredText(text)}</Body>
          <Note>
            {coloredText(`${STATUSES[weakTo].name} counts double on it. ${STATUSES[immune].name} does nothing.`)}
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
  icon: { width: 56, height: 44 },
  tile: { flex: 1 },
  large: { height: 230 },
  part: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  partArt: { width: 90, height: 70 },
  partText: { flex: 1, gap: 2 },
});
