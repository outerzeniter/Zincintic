import type { Random } from '../fight/fight.ts';
import type { Circuit } from '../world/circuits.ts';
import { CREATURES } from '../world/creatures.ts';
import type { DailyChange } from '../world/daily.ts';
import { type ItemId, ITEMS, type OwnedItems } from './items.ts';
import { foundIn, type Material, type Materials } from './materials.ts';

export type Reward = { parts: number; materials: Materials; items: ItemId[]; creature: string | null };

type Found = { items: OwnedItems; merged: ItemId[]; creatures: string[] };

const HOUR_IS_WORTH = 30;

/**
 * Parts a session is worth. Each extra hour is worth twice as much as the one before it, so one
 * long session always beats several short ones that add up to the same time.
 */
export const sessionWorth = (minutes: number) => HOUR_IS_WORTH * (2 ** (minutes / 60) - 1);

const GUARD_BONUS = { boss: 1.5, mini: 1.25 };
const TREASURE_BONUS = 2;
/** What is left of the parts each time a room is made easier. */
const EASED = 0.75;

/** Which room was opened, and how: the length of the session, and how often it was made easier. */
export type Opened = { circuit: Circuit; room: number; minutes: number; eased?: number };

export type Expected = {
  parts: number;
  /** How many of each material turn up on average. Below 1, it is the chance of finding one. */
  materials: { material: Material; amount: number }[];
};

/** What a room will hold, for showing before a session starts. */
export function expectedReward({ circuit, room, minutes, eased = 0 }: Opened, today: DailyChange): Expected {
  const { guard, treasure } = circuit.rooms[room];
  const worth =
    sessionWorth(minutes) *
    circuit.richness *
    (guard ? GUARD_BONUS[guard] : 1) *
    (treasure ? TREASURE_BONUS : 1) *
    (today.parts ?? 1) *
    EASED ** eased;
  return {
    // Rounding down, because rounding up would make several short sessions worth more.
    parts: Math.max(1, Math.floor(worth)),
    materials: foundIn(circuit.id).map((material) => ({ material, amount: worth * material.rate })),
  };
}

/** A session worth this many parts, about 40 minutes, always finds an item. */
const WORTH_AN_ITEM = 18;
const MOST_ITEMS = 2;
const CREATURE_CHANCE = 0.45;

/** Rolls what a cleared room holds. Only items and creatures not found yet can turn up. */
export function rollReward(opened: Opened, today: DailyChange, found: Found, random: Random): Reward {
  const { circuit, room, minutes } = opened;
  const { guard, treasure } = circuit.rooms[room];
  const pick = <T>(from: T[]) => from.splice(Math.floor(random() * from.length), 1);
  /** 2.3 is always 2, with a 30% chance of a third. */
  const roll = (amount: number) => Math.floor(amount + random());

  const expected = expectedReward(opened, today);
  const materials: Materials = {};
  for (const { material, amount } of expected.materials) {
    const count = roll(amount);
    if (count > 0) materials[material.id] = count;
  }

  const unfound = circuit.loot.filter((id) => !(id in found.items) && !found.merged.includes(id));
  // The kind of item is picked first, because there are more weapons than anything else.
  const pickItem = () => {
    const slots = [...new Set(unfound.map((id) => ITEMS[id].slot))];
    const slot = slots[Math.floor(random() * slots.length)];
    const [item] = pick(unfound.filter((id) => ITEMS[id].slot === slot));
    if (item) unfound.splice(unfound.indexOf(item), 1);
    return item ? [item] : [];
  };
  const drops = Math.min(MOST_ITEMS, (sessionWorth(minutes) / WORTH_AN_ITEM) * (today.drops ?? 1));
  const count = roll(guard === 'boss' || treasure ? Math.max(1, drops) : drops);
  const items: ItemId[] = [];
  for (let i = 0; i < count; i++) items.push(...pickItem());

  const unseen = CREATURES.filter((c) => c.circuit === circuit.id && !found.creatures.includes(c.id));
  const appears = today.creatureAlways || random() < CREATURE_CHANCE;
  const [creature] = appears ? pick(unseen) : [];

  return { parts: expected.parts, materials, items, creature: creature?.id ?? null };
}
