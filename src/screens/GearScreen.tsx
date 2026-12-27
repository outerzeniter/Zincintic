import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { CLASS_ART } from '../art/items/index.ts';
import { EVOLVED_ITEMS, type ItemId, ITEMS, type Slot, SLOTS } from '../game/items/items.ts';
import { canMerge, canUpgradeAny, type Save } from '../game/save/save.ts';
import type { Action } from '../game/save/update.ts';
import { ItemArt } from '../ui/items/ItemArt';
import { ItemPage } from '../ui/items/ItemPage';
import { PartsBox } from '../ui/items/PartsBox';
import { AsciiArt } from '../ui/shared/AsciiArt';
import { Body, ChoiceRow, Heading, Title } from '../ui/shared/components';
import { DropDown } from '../ui/shared/DropDown';
import { Sheet } from '../ui/shared/Sheet';
import { type Tile, TileGrid, UnknownPicture } from '../ui/shared/TileGrid';

const PAGES: { id: Page; name: string; slots: Slot[] }[] = [
  { id: 'weapons', name: 'Weapons', slots: ['weapon'] },
  { id: 'armor', name: 'Armor', slots: ['helmet', 'chest', 'gauntlets', 'boots'] },
  { id: 'tools', name: 'Tools', slots: ['tool'] },
];

type Page = 'weapons' | 'armor' | 'tools';
type Props = { save: Save; dispatch: (action: Action) => void };

/**
 * What you wear and own. Only the sections that are open are drawn, and their pictures stand still,
 * because someone who owns everything has more than a hundred items.
 */
export function GearScreen({ save, dispatch }: Props) {
  const [page, setPage] = useState<Page>('weapons');
  const [viewed, setViewed] = useState<ItemId | null>(null);

  const tileOf = (id: ItemId, note?: string): Tile => ({
    id,
    name: ITEMS[id].name,
    note,
    picture: <ItemArt id={id} animated={false} maxFontSize={9} style={styles.picture} />,
    onPress: () => setViewed(id),
  });

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Title>Gear</Title>
      <Body>You have {save.parts} parts. Tap an item to equip or upgrade it.</Body>
      <PartsBox owned={save.materials} />
      <Heading>Equipped</Heading>
      <TileGrid
        tiles={SLOTS.map(({ id: slot, name }) => {
          const id = save.loadout[slot];
          return id ? tileOf(id, name) : { id: slot, name: 'Empty', note: name, picture: <UnknownPicture /> };
        })}
      />
      <Heading>Everything you own</Heading>
      <ChoiceRow label="Gear page" options={PAGES} selected={page} onSelect={setPage} />
      {/* The key opens the right section again when another page is chosen. */}
      <Sections key={page} slots={PAGES.find(({ id }) => id === page)!.slots} save={save} tileOf={tileOf} />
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

type SectionsProps = { slots: Slot[]; save: Save; tileOf: (id: ItemId, note?: string) => Tile };

/** The items for these slots, by class. The class of what you wear starts open. */
function Sections({ slots, save, tileOf }: SectionsProps) {
  const owned = Object.keys(save.items).filter((id) => slots.includes(ITEMS[id].slot));
  const isWorn = (id: ItemId) => save.loadout[ITEMS[id].slot] === id;
  const classes = [...new Set(Object.values(ITEMS).map(({ itemClass }) => itemClass))].filter((itemClass) =>
    owned.some((id) => ITEMS[id].itemClass === itemClass),
  );
  const [open] = useState(() => ITEMS[owned.find(isWorn) ?? owned[0]]?.itemClass);
  if (owned.length === 0) return <Body>You haven't found anything like this yet.</Body>;

  return classes.map((itemClass) => {
    const items = owned.filter((id) => ITEMS[id].itemClass === itemClass);
    const ready = items.filter((id) => chanceFor(save, id)).length;
    return (
      <DropDown
        key={itemClass}
        title={itemClass}
        note={`${items.length} owned${ready > 0 ? `, ${ready} to upgrade` : ''}`}
        icon={<AsciiArt art={CLASS_ART[itemClass].picture} maxFontSize={6} style={styles.icon} />}
        startsOpen={itemClass === open}
      >
        <TileGrid
          tiles={items.map((id) => ({
            ...tileOf(id, isWorn(id) ? 'Equipped' : chanceFor(save, id)),
            highlight: isWorn(id),
          }))}
        />
      </DropDown>
    );
  });
}

/** What you can do with an item right now, if anything. */
function chanceFor(save: Save, id: ItemId): string | undefined {
  if (EVOLVED_ITEMS.some((item) => item.from!.includes(id) && canMerge(save, item.id))) return 'Can merge';
  return canUpgradeAny(save, id) ? 'Can upgrade' : undefined;
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 14 },
  picture: { flex: 1 },
  icon: { width: 56, height: 44 },
});
