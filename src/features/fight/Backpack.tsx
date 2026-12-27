import { useState } from 'react';

import { type Loadout, type OwnedItems, SLOTS } from '../../game/items/items.ts';
import { Note, Panel, Title } from '../../ui/components';
import { IconButton } from '../../ui/IconButton';
import { ItemSummary } from '../../ui/items/ItemSummary';
import { Sheet } from '../../ui/Sheet';

const ICON = 'M9 8V6a3 3 0 016 0v2M6 12a4 4 0 014-4h4a4 4 0 014 4v9H6zM9 21v-6h6v6M9 12h6';

/** The backpack icon, and the equipment list it opens. */
export function Backpack({ items, loadout }: { items: OwnedItems; loadout: Loadout }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <IconButton primary icon={ICON} label="Open backpack" onPress={() => setOpen(true)} />

      <Sheet open={open} onClose={() => setOpen(false)} closeLabel="Close backpack">
        <Title>Equipment</Title>
        {SLOTS.map(({ id: slot, name }) => {
          const id = loadout[slot];
          return (
            <Panel key={slot}>
              <Note>{name}</Note>
              {id ? <ItemSummary id={id} upgrades={items[id]} /> : <Note>Nothing equipped</Note>}
            </Panel>
          );
        })}
      </Sheet>
    </>
  );
}
