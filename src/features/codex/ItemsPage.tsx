import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { CLASS_ART } from '../../art/items/index.ts';
import type { Item, ItemId } from '../../game/items/items.ts';
import type { Save } from '../../game/save/save.ts';
import { AsciiArt } from '../../ui/AsciiArt';
import { Note } from '../../ui/components';
import { DropDown } from '../../ui/DropDown';
import { isWide, ItemArt } from '../../ui/items/ItemArt';
import { Sheet } from '../../ui/Sheet';
import { TileGrid, UnknownPicture } from '../../ui/TileGrid';
import { ItemPage } from '../gear/ItemPage';

export function ItemsPage({ items, save, startsOpen }: { items: Item[]; save: Save; startsOpen: boolean }) {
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

const styles = StyleSheet.create({
  icon: { width: 56, height: 44 },
  tile: { flex: 1 },
});
