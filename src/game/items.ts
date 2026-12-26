// Every item is plain data. To add one, add an entry to ITEMS; nothing else needs to change.

export type Card = {
  id: string;
  name: string;
  /** Charge spent to play it. */
  cost: number;
  damage?: number;
  block?: number;
  draw?: number;
  /** Damages every enemy instead of only the target. */
  hitsAll?: boolean;
};

export type ItemLevel = {
  /** Parts needed to upgrade to this level. The first level costs nothing. */
  cost: number;
  /** The cards this item puts in your deck, and how many of each. */
  cards: { card: Card; count: number }[];
};

export type Item = {
  id: string;
  name: string;
  slot: 'weapon' | 'armor' | 'tool';
  itemClass: string;
  levels: ItemLevel[];
};

const slash = (damage: number): Card => ({ id: 'slash', name: 'Slash', cost: 1, damage });
const arcSweep = (damage: number): Card => ({
  id: 'arc-sweep',
  name: 'Arc Sweep',
  cost: 2,
  damage,
  hitsAll: true,
});
const brace: Card = { id: 'brace', name: 'Brace', cost: 1, block: 5 };
const scan: Card = { id: 'scan', name: 'Scan', cost: 0, draw: 2 };

export const ITEMS = {
  'arc-blade': {
    id: 'arc-blade',
    name: 'Arc Blade',
    slot: 'weapon',
    itemClass: 'Swords',
    levels: [
      { cost: 0, cards: [{ card: slash(6), count: 5 }] },
      { cost: 10, cards: [{ card: slash(7), count: 5 }, { card: arcSweep(16), count: 1 }] },
      { cost: 20, cards: [{ card: slash(9), count: 5 }, { card: arcSweep(20), count: 2 }] },
    ],
  },
  'plated-vest': {
    id: 'plated-vest',
    name: 'Plated Vest',
    slot: 'armor',
    itemClass: 'Armor',
    levels: [{ cost: 0, cards: [{ card: brace, count: 4 }] }],
  },
  'scout-drone': {
    id: 'scout-drone',
    name: 'Scout Drone',
    slot: 'tool',
    itemClass: 'Drones',
    levels: [{ cost: 0, cards: [{ card: scan, count: 1 }] }],
  },
} satisfies Record<string, Item>;

export type ItemId = keyof typeof ITEMS;

/** The items a player owns, with the level of each. Levels start at 1. */
export type OwnedItems = Record<ItemId, number>;

export const STARTING_ITEMS: OwnedItems = {
  'arc-blade': 1,
  'plated-vest': 1,
  'scout-drone': 1,
};

export function itemLevel(id: ItemId, level: number): ItemLevel {
  return ITEMS[id].levels[level - 1];
}

/** The next level of an item, or undefined when it is fully upgraded. */
export function nextLevel(id: ItemId, level: number): ItemLevel | undefined {
  return (ITEMS[id].levels as ItemLevel[])[level];
}

export function describeCard(card: Card): string {
  return [
    card.damage && `${card.damage} damage${card.hitsAll ? ' to all' : ''}`,
    card.block && `${card.block} block`,
    card.draw && `Draw ${card.draw} cards`,
  ]
    .filter(Boolean)
    .join(', ');
}

export function buildDeck(items: OwnedItems): Card[] {
  return (Object.keys(items) as ItemId[]).flatMap((id) =>
    itemLevel(id, items[id]).cards.flatMap(({ card, count }) => Array<Card>(count).fill(card)),
  );
}
