import {
  describeEffects, describePerk, type Effect, enhance, isOnEnemy, type Perk, type Reach,
} from '../fight/effects.ts';
import { ownEffects, trapEffects, trapReach } from '../fight/traps.ts';
import { ITEM_LIST } from './list/index.ts';

export type Card = {
  id: string;
  name: string;
  /** Charge spent to play it. */
  cost: number;
  effects: Effect[];
  /** The item it came from, for its picture. */
  item?: ItemId;
  /** How far it gets. */
  reach?: Reach;
  /** It leaves a trap on the floor instead of hitting anyone right away. See traps.ts. */
  trap?: boolean;
};

export type CardStack = { card: Card; count: number };

export type Slot = 'weapon' | 'helmet' | 'chest' | 'gauntlets' | 'boots' | 'tool';

export const SLOTS: { id: Slot; name: string }[] = [
  { id: 'weapon', name: 'Weapon' },
  { id: 'helmet', name: 'Helmet' },
  { id: 'chest', name: 'Chestplate' },
  { id: 'gauntlets', name: 'Gauntlets' },
  { id: 'boots', name: 'Boots' },
  { id: 'tool', name: 'Tool' },
];

/** Something an upgrade can add to an item: more cards, or another effect of its own. */
export type Extra = CardStack | Perk;

export type Item = {
  id: ItemId;
  name: string;
  slot: Slot;
  /** The codex heading it is listed under. */
  itemClass: string;
  text: string;
  /** The cards it puts in your deck. */
  cards: CardStack[];
  /** The effect only this item has. */
  perk: Perk;
  /** Extra health while it is equipped, and how much more each time it is enhanced. */
  health: number;
  healthPerEnhance: number;
  /** What upgrades can add, in order. */
  extras: Extra[];
  /** The two items it is merged from. Only evolved items have this. */
  from?: [ItemId, ItemId];
};

export type ItemId = string;

export const ITEMS: Record<ItemId, Item> = Object.fromEntries(ITEM_LIST.map((item) => [item.id, item]));

/** How far the attacks of each class get. Classes that aren't here hit anyone you can see. */
const REACH: Record<string, Reach> = {
  Swords: 'close',
  Hammers: 'close',
  Daggers: 'close',
  Gauntlets: 'close',
  Spears: 'long',
  Flails: 'long',
  Whips: 'long',
  Bows: 'far',
  Blasters: 'far',
  Staffs: 'far',
};

export const weaponReach = ({ weapon }: Loadout): Reach => (weapon && REACH[ITEMS[weapon].itemClass]) || 'far';

/** How often an item was enhanced, and how many of its extras were added. */
export type Upgrades = { enhanced: number; added: number };

/** The items a player owns, with the upgrades of each. */
export type OwnedItems = Record<ItemId, Upgrades>;

export type Loadout = Partial<Record<Slot, ItemId>>;

export const NOT_UPGRADED: Upgrades = { enhanced: 0, added: 0 };

export const STARTING_ITEMS: OwnedItems = {
  'arc-blade': NOT_UPGRADED,
  'plated-vest': NOT_UPGRADED,
  'scout-drone': NOT_UPGRADED,
};

export const STARTING_LOADOUT: Loadout = {
  weapon: 'arc-blade',
  chest: 'plated-vest',
  tool: 'scout-drone',
};

/** The two ways to upgrade: make everything stronger, or add something new. */
export type UpgradeKind = 'enhance' | 'add';

const MAX_ENHANCED = 3;

export const levelOf = ({ enhanced, added }: Upgrades) => 1 + enhanced + added;

export const maxLevel = (id: ItemId) => 1 + MAX_ENHANCED + ITEMS[id].extras.length;

/** The item after one more upgrade, or null when there is nothing left of that kind. */
export function upgraded(id: ItemId, upgrades: Upgrades, kind: UpgradeKind): Upgrades | null {
  const { enhanced, added } = upgrades;
  if (kind === 'enhance') return enhanced < MAX_ENHANCED ? { enhanced: enhanced + 1, added } : null;
  return added < ITEMS[id].extras.length ? { enhanced, added: added + 1 } : null;
}

export type ItemStats = { cards: CardStack[]; perks: Perk[]; health: number };

/** Hitting from up close is a risk, so it does more. */
const MELEE_DAMAGE: Record<Reach, number> = { close: 1.25, long: 1, far: 1 };

const withReach = (effect: Effect, reach: Reach = 'far'): Effect =>
  effect.type === 'damage' ? { ...effect, amount: Math.ceil(effect.amount * MELEE_DAMAGE[reach]) } : effect;

/** What an item gives you with its upgrades counted. */
export function itemStats(id: ItemId, { enhanced, added }: Upgrades): ItemStats {
  const item = ITEMS[id];
  const extras = item.extras.slice(0, added);
  const stronger = (effects: Effect[]) => effects.map((effect) => enhance(effect, enhanced));
  return {
    cards: [...item.cards, ...extras.filter((extra) => 'card' in extra)].map(({ card, count }) => ({
      card: {
        ...card,
        item: id,
        reach: REACH[item.itemClass],
        trap: item.itemClass === 'Traps' && card.effects.some(isOnEnemy),
        effects: stronger(card.effects).map((effect) => withReach(effect, REACH[item.itemClass])),
      },
      count,
    })),
    perks: [item.perk, ...extras.filter((extra) => 'when' in extra)].map((perk) => ({
      ...perk,
      effects: stronger(perk.effects),
    })),
    health: item.health + item.healthPerEnhance * enhanced,
  };
}

export const EVOLVED_ITEMS = ITEM_LIST.filter((item) => item.from);

/** Level both items need, and the cogs it costs, to merge them. */
export const MERGE_LEVEL = 3;
export const MERGE_COST = 250;

export const BASE_HEALTH = 32;

/** Everything the equipped items bring to a fight. */
export function equipment(items: OwnedItems, loadout: Loadout) {
  const stats = Object.values(loadout).map((id) => itemStats(id, items[id]));
  return {
    deck: stats.flatMap(({ cards }) =>
      cards.flatMap(({ card, count }) => Array<Card>(count).fill(card)),
    ),
    perks: stats.flatMap(({ perks }) => perks),
    maxHealth: stats.reduce((sum, { health }) => sum + health, BASE_HEALTH),
  };
}

/** Such as "7 damage, burn 2", or "5 block. Trap, 1 tile around: weaken 7". */
export function describeCard(card: Card): string {
  if (!card.trap) return describeEffects(card.effects);
  const own = ownEffects(card);
  const reach = trapReach(card);
  // Everyone in reach is hit anyway, so it doesn't have to say so for each effect.
  const left = trapEffects(card).map((effect) => ({ ...effect, all: false }));
  const text = `Trap, ${reach} ${reach === 1 ? 'tile' : 'tiles'} around: ${describeEffects(left).toLowerCase()}`;
  return own.length > 0 ? `${describeEffects(own)}. ${text}` : text;
}

/** Every effect an item can have right now, for explaining them. */
export const effectsOf = ({ cards, perks }: ItemStats): Effect[] => [
  ...perks.flatMap(({ effects }) => effects),
  ...cards.flatMap(({ card }) => card.effects),
];

export type Change = { name: string; before: string | null; after: string };

/** What the next upgrade of this kind would change. Things that are new have no `before`. */
export function upgradeChanges(id: ItemId, upgrades: Upgrades, kind: UpgradeKind): Change[] {
  const next = upgraded(id, upgrades, kind);
  if (!next) return [];
  const lines = ({ cards, perks, health }: ItemStats) =>
    new Map([
      ...perks.map((perk) => [perk.name, describeEffects(perk.effects)] as const),
      ...cards.map(({ card, count }) => [`${card.name} × ${count}`, describeCard(card)] as const),
      ...(health ? [['Extra health', `${health}`] as const] : []),
    ]);
  const now = lines(itemStats(id, upgrades));
  const stats = itemStats(id, next);
  return [...lines(stats)]
    .filter(([name, text]) => now.get(name) !== text)
    .map(([name, after]) => {
      const before = now.get(name) ?? null;
      const perk = stats.perks.find((other) => other.name === name);
      // A new effect also needs to say when it happens.
      return { name, before, after: perk && !before ? describePerk(perk) : after };
    });
}

/** Puts copies of the same card together, in the order they were drawn. */
export function stackCards(cards: Card[]): (CardStack & { index: number })[] {
  const stacks: (CardStack & { index: number })[] = [];
  cards.forEach((card, index) => {
    const same = stacks.find((stack) => stack.card.id === card.id && stack.card.item === card.item);
    if (same) same.count++;
    else stacks.push({ card, count: 1, index });
  });
  return stacks;
}
