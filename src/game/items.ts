// Every item is plain data. To add one, add a line to the lists below; the codex, loot drops,
// equipment screen and upgrades all read from here.

export type Card = {
  id: string;
  name: string;
  /** Charge spent to play it. */
  cost: number;
  damage?: number;
  /** How many times the damage lands. Once if left out. */
  hits?: number;
  /** Damages every enemy instead of only the target. */
  hitsAll?: boolean;
  /** Ignores the enemy's block. */
  pierce?: boolean;
  block?: number;
  draw?: number;
  heal?: number;
  /** Charge gained this turn. */
  charge?: number;
  /** Lowers the damage of the enemy's next move. */
  weaken?: number;
  /** Damage at the end of each enemy turn. It drops by 1 every time. */
  burn?: number;
};

export type Slot = 'weapon' | 'helmet' | 'chest' | 'gauntlets' | 'boots' | 'tool';

export const SLOTS: { id: Slot; name: string }[] = [
  { id: 'weapon', name: 'Weapon' },
  { id: 'helmet', name: 'Helmet' },
  { id: 'chest', name: 'Chestplate' },
  { id: 'gauntlets', name: 'Gauntlets' },
  { id: 'boots', name: 'Boots' },
  { id: 'tool', name: 'Tool' },
];

export type CardStack = { card: Card; count: number };

export type ItemLevel = {
  /** Parts needed to upgrade to this level. The first level costs nothing. */
  cost: number;
  /** The cards this item puts in your deck, and how many of each. */
  cards: CardStack[];
  /** Extra health while it is equipped. */
  health?: number;
};

export type Item = {
  id: string;
  name: string;
  slot: Slot;
  /** The codex heading it is listed under. */
  itemClass: string;
  levels: ItemLevel[];
};

type CardStats = Omit<Card, 'id' | 'name' | 'cost'>;

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

const card = (name: string, cost: number, stats: CardStats): Card => ({
  id: slug(name),
  name,
  cost,
  ...stats,
});

/** A stronger copy of a card. Only the numbers that make it hit, block or heal harder grow. */
function stronger(base: Card, by: number): Card {
  const grown = { ...base };
  for (const stat of ['damage', 'block', 'heal', 'weaken', 'burn'] as const) {
    const value = base[stat];
    if (value) grown[stat] = Math.round(value * by);
  }
  return grown;
}

const LEVEL_COSTS = [0, 10, 20];

/** Level 2 adds damage and unlocks the second attack. Level 3 improves both. */
function weapon(itemClass: string, name: string, main: Card, count: number, second: Card): Item {
  return {
    id: slug(name),
    name,
    slot: 'weapon',
    itemClass,
    levels: [
      { cost: LEVEL_COSTS[0], cards: [{ card: main, count }] },
      {
        cost: LEVEL_COSTS[1],
        cards: [
          { card: stronger(main, 1.17), count },
          { card: second, count: 1 },
        ],
      },
      {
        cost: LEVEL_COSTS[2],
        cards: [
          { card: stronger(main, 1.5), count },
          { card: stronger(second, 1.25), count: 2 },
        ],
      },
    ],
  };
}

/** Armor and tools keep the same cards, and each level makes them stronger. */
function gear(
  slot: Exclude<Slot, 'weapon'>,
  itemClass: string,
  name: string,
  main: Card,
  count: number,
  health = 0,
): Item {
  return {
    id: slug(name),
    name,
    slot,
    itemClass,
    levels: LEVEL_COSTS.map((cost, level) => ({
      cost,
      cards: [{ card: stronger(main, 1 + level * 0.3), count: count + (level === 2 ? 1 : 0) }],
      health: health + level * 2,
    })),
  };
}

const slash = card('Slash', 1, { damage: 6 });
const stab = card('Stab', 1, { damage: 4, block: 3 });
const shot = card('Drawn Shot', 2, { damage: 13 });
const smash = card('Smash', 2, { damage: 12, pierce: true });
const jab = card('Jab', 1, { damage: 4, draw: 1 });
const blast = card('Blast', 1, { damage: 8 });
const swing = card('Swing', 1, { damage: 5, hitsAll: true, weaken: 1 });
const lash = card('Lash', 1, { damage: 4, burn: 2 });
const glow = card('Glow', 1, { damage: 5, heal: 1 });

const LIST: Item[] = [
  // Weapons
  weapon('Swords', 'Arc Blade', slash, 5, card('Arc Sweep', 2, { damage: 16, hitsAll: true })),
  weapon('Swords', 'Fuse Saber', slash, 5, card('Short Fuse', 1, { damage: 5, burn: 5 })),
  weapon('Swords', 'Splitwire', slash, 5, card('Split Cut', 2, { damage: 7, hits: 3 })),
  weapon('Spears', 'Live Wire', stab, 5, card('Shock Line', 1, { damage: 6, weaken: 5 })),
  weapon('Spears', 'Long Probe', stab, 5, card('Deep Probe', 2, { damage: 17, pierce: true })),
  weapon('Spears', 'Trident Node', stab, 5, card('Three Points', 2, { damage: 6, hits: 3 })),
  weapon('Bows', 'Volt Bow', shot, 4, card('Chain Bolt', 2, { damage: 14, hitsAll: true })),
  weapon('Bows', 'Coil Crossbow', shot, 4, card('Wound Coil', 3, { damage: 30 })),
  weapon('Bows', 'Relay Bow', shot, 4, card('Relay Shot', 1, { damage: 6, draw: 2 })),
  weapon('Hammers', 'Ground Hammer', smash, 4, card('Ground Out', 2, { damage: 10, hitsAll: true, pierce: true })),
  weapon('Hammers', 'Piston Maul', smash, 4, card('Piston Drop', 3, { damage: 28, pierce: true })),
  weapon('Hammers', 'Breaker', smash, 4, card('Trip Breaker', 2, { damage: 10, weaken: 8 })),
  weapon('Daggers', 'Short Pin', jab, 6, card('Pinprick', 0, { damage: 6 })),
  weapon('Daggers', 'Twin Shards', jab, 6, card('Twin Cut', 1, { damage: 6, hits: 2 })),
  weapon('Daggers', 'Solder Knife', jab, 6, card('Hot Solder', 1, { damage: 3, burn: 6 })),
  weapon('Blasters', 'Spark Pistol', blast, 3, card('Double Tap', 1, { damage: 6, hits: 2 })),
  weapon('Blasters', 'Rail Rifle', blast, 3, card('Rail Shot', 2, { damage: 20, pierce: true })),
  weapon('Blasters', 'Capacitor Cannon', blast, 3, card('Full Discharge', 3, { damage: 22, hitsAll: true })),
  weapon('Flails', 'Frost Flail', swing, 5, card('Cold Snap', 2, { damage: 12, hitsAll: true, weaken: 5 })),
  weapon('Whips', 'Thorn Whip', lash, 5, card('Bramble', 2, { damage: 6, hitsAll: true, burn: 5 })),
  weapon('Staffs', 'Lantern Staff', glow, 5, card('Flare', 2, { damage: 14, heal: 4 })),

  // Armor
  gear('helmet', 'Helmets', 'Visor Helm', card('Focus Lens', 0, { draw: 1, block: 2 }), 1, 3),
  gear('helmet', 'Helmets', 'Antenna Helm', card('Good Signal', 1, { draw: 3 }), 1, 3),
  gear('helmet', 'Helmets', 'Scout Hood', card('Lie Low', 0, { block: 4 }), 1, 2),
  gear('chest', 'Chestplates', 'Plated Vest', card('Brace', 1, { block: 5 }), 4),
  gear('chest', 'Chestplates', 'Coil Harness', card('Recoil', 1, { block: 4, damage: 2 }), 4),
  gear('chest', 'Chestplates', 'Fiber Cloak', card('Fold', 1, { block: 4, draw: 1 }), 3),
  gear('chest', 'Chestplates', 'Bark Plate', card('Harden', 1, { block: 6, heal: 1 }), 3, 2),
  gear('gauntlets', 'Gauntlets', 'Grip Glove', card('Firm Grip', 1, { block: 4, damage: 4 }), 1, 1),
  gear('gauntlets', 'Gauntlets', 'Knuckle Guard', card('Backhand', 1, { damage: 8 }), 1, 1),
  gear('gauntlets', 'Gauntlets', 'Wrist Coil', card('Overcharge', 0, { charge: 1 }), 1),
  gear('boots', 'Boots', 'Ground Boots', card('Stand Firm', 1, { block: 8 }), 1, 1),
  gear('boots', 'Boots', 'Spring Boots', card('Leap', 0, { draw: 1, block: 2 }), 1, 1),
  gear('boots', 'Boots', 'Quiet Boots', card('Sidestep', 1, { weaken: 7 }), 1, 1),
  gear('boots', 'Boots', 'Shadow Boots', card('Vanish', 1, { weaken: 6, draw: 1 }), 1, 1),

  // Tools
  gear('tool', 'Drones', 'Scout Drone', card('Scan', 0, { draw: 2 }), 1),
  gear('tool', 'Drones', 'Repair Drone', card('Patch Up', 1, { heal: 6 }), 1),
  gear('tool', 'Drones', 'Decoy Drone', card('Decoy', 1, { weaken: 9 }), 1),
  gear('tool', 'Drones', 'Ice Drone', card('Chill', 0, { weaken: 4, damage: 3 }), 1),
  gear('tool', 'Shields', 'Pulse Shield', card('Pulse', 1, { block: 7, damage: 3 }), 1),
  gear('tool', 'Shields', 'Wall Panel', card('Wall Up', 2, { block: 15 }), 1),
  gear('tool', 'Shields', 'Bubble Field', card('Bubble', 1, { block: 6, heal: 2 }), 1),
  gear('tool', 'Shields', 'Coolant Tank', card('Vent Coolant', 1, { weaken: 4, block: 5 }), 1),
  gear('tool', 'Scanners', 'Wall Scanner', card('Find Weak Spot', 1, { damage: 9, pierce: true }), 1),
  gear('tool', 'Scanners', 'Loot Finder', card('Dig Around', 0, { draw: 1, charge: 1 }), 1),
  gear('tool', 'Scanners', 'Key Reader', card('Read Pattern', 1, { draw: 2, block: 4 }), 1),
  gear('tool', 'Scanners', 'Echo Scanner', card('Echo', 0, { draw: 2, block: 2 }), 1),
  gear('tool', 'Traps', 'Snare Mine', card('Snare', 1, { damage: 6, weaken: 4 }), 1),
  gear('tool', 'Traps', 'Shock Tile', card('Shock Tile', 1, { damage: 7, hitsAll: true }), 1),
  gear('tool', 'Traps', 'Foam Canister', card('Foam', 1, { block: 5, weaken: 4 }), 1),
  gear('tool', 'Traps', 'Seed Trap', card('Sprout', 1, { burn: 6 }), 1),
];

export type ItemId = string;

export const ITEMS: Record<ItemId, Item> = Object.fromEntries(LIST.map((item) => [item.id, item]));

/** The items a player owns, with the level of each. Levels start at 1. */
export type OwnedItems = Record<ItemId, number>;

export type Loadout = Partial<Record<Slot, ItemId>>;

export const STARTING_ITEMS: OwnedItems = {
  'arc-blade': 1,
  'plated-vest': 1,
  'scout-drone': 1,
};

export const STARTING_LOADOUT: Loadout = {
  weapon: 'arc-blade',
  chest: 'plated-vest',
  tool: 'scout-drone',
};

export function itemLevel(id: ItemId, level: number): ItemLevel {
  return ITEMS[id].levels[level - 1];
}

/** The next level of an item, or undefined when it is fully upgraded. */
export function nextLevel(id: ItemId, level: number): ItemLevel | undefined {
  return ITEMS[id].levels[level];
}

const equippedLevels = (items: OwnedItems, loadout: Loadout) =>
  Object.values(loadout).map((id) => itemLevel(id, items[id]));

export function buildDeck(items: OwnedItems, loadout: Loadout): Card[] {
  return equippedLevels(items, loadout).flatMap((level) =>
    level.cards.flatMap(({ card, count }) => Array<Card>(count).fill(card)),
  );
}

export const BASE_HEALTH = 32;

export function maxHealth(items: OwnedItems, loadout: Loadout): number {
  return equippedLevels(items, loadout).reduce((sum, level) => sum + (level.health ?? 0), BASE_HEALTH);
}

export function describeCard(card: Card): string {
  const times = card.hits ? ` × ${card.hits}` : '';
  return [
    card.damage &&
      `${card.damage}${times} damage${card.hitsAll ? ' to all' : ''}${card.pierce ? ', ignores block' : ''}`,
    card.burn && `burn ${card.burn}`,
    card.weaken && `weaken ${card.weaken}`,
    card.block && `${card.block} block`,
    card.heal && `heal ${card.heal}`,
    card.draw && `draw ${card.draw}`,
    card.charge && `+${card.charge} charge`,
  ]
    .filter(Boolean)
    .join(', ');
}
