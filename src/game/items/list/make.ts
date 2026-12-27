// Shorthands that keep the lists of items short.

import {
  block, burn, damage, draw, type Effect, heal, type Perk, type Trigger, weaken,
} from '../../fight/effects.ts';
import type { Card, CardStack, Extra, Item, Slot } from '../items.ts';

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

export const card = (name: string, cost: number, ...effects: Effect[]): Card => ({
  id: slug(name),
  name,
  cost,
  effects,
});

export const cards = (count: number, name: string, cost: number, ...effects: Effect[]): CardStack => ({
  card: card(name, cost, ...effects),
  count,
});

export const perk = (name: string, when: Trigger, effects: Effect[], every?: number): Perk => ({
  name,
  when,
  effects,
  every,
});

/** The main attack of each weapon class. */
const WEAPON_CARDS: Record<string, CardStack> = {
  Swords: cards(5, 'Slash', 1, damage(6)),
  Spears: cards(5, 'Stab', 1, damage(4), block(3)),
  Bows: cards(4, 'Drawn Shot', 2, damage(13)),
  Hammers: cards(4, 'Smash', 2, damage(12, { pierce: true })),
  Daggers: cards(6, 'Jab', 1, damage(4), draw(1)),
  Blasters: cards(3, 'Blast', 1, damage(8)),
  Flails: cards(5, 'Swing', 1, damage(5, { all: true }), weaken(1, { all: true })),
  Whips: cards(5, 'Lash', 1, damage(4), burn(3)),
  Staffs: cards(5, 'Glow', 1, damage(5), heal(1)),
};

const ARMOR: Record<Exclude<Slot, 'weapon' | 'tool'>, { itemClass: string; health: number }> = {
  helmet: { itemClass: 'Helmets', health: 3 },
  chest: { itemClass: 'Chestplates', health: 0 },
  gauntlets: { itemClass: 'Gauntlets', health: 1 },
  boots: { itemClass: 'Boots', health: 1 },
};

export const weapon = (itemClass: string, name: string, text: string, own: Perk, ...extras: Extra[]): Item => ({
  id: slug(name),
  name,
  slot: 'weapon',
  itemClass,
  text,
  cards: [WEAPON_CARDS[itemClass]],
  perk: own,
  health: 0,
  healthPerEnhance: 0,
  extras,
});

export const armor = (
  slot: keyof typeof ARMOR,
  name: string,
  text: string,
  main: CardStack,
  own: Perk,
  ...extras: Extra[]
): Item => ({
  id: slug(name),
  name,
  slot,
  itemClass: ARMOR[slot].itemClass,
  text,
  cards: [main],
  perk: own,
  health: ARMOR[slot].health,
  healthPerEnhance: 2,
  extras,
});

export const tool = (
  itemClass: string,
  name: string,
  text: string,
  main: CardStack,
  own: Perk,
  ...extras: Extra[]
): Item => ({
  id: slug(name),
  name,
  slot: 'tool',
  itemClass,
  text,
  cards: [main],
  perk: own,
  health: 0,
  healthPerEnhance: 1,
  extras,
});

/** An item made by merging two others. Weapons bring their own cards instead of their class's. */
export const evolved = (from: [string, string], item: Item, main = item.cards): Item => ({
  ...item,
  cards: main,
  from,
});

export const ALL = { all: true };
