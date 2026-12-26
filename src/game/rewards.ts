import { type Circuit, guards } from './circuits.ts';
import { classById, type ClassId } from './classes.ts';
import { CREATURES } from './creatures.ts';
import type { DailyChange } from './daily.ts';
import { ENEMIES } from './enemies.ts';
import type { Random } from './fight.ts';
import type { ItemId, OwnedItems } from './items.ts';

export type Reward = { parts: number; items: ItemId[]; creature: string | null };

type Found = { items: OwnedItems; merged: ItemId[]; creatures: string[] };

const CREATURE_CHANCE = 0.45;

/** Rolls what a cleared room holds. Only items and creatures not found yet can turn up. */
export function rollReward(
  circuit: Circuit,
  room: number,
  visit: { class: ClassId; seed: number },
  today: DailyChange,
  found: Found,
  random: Random,
): Reward {
  const { boss, treasure } = circuit.rooms[room];
  const sessionClass = classById(visit.class);
  const pick = <T>(from: T[]) => from.splice(Math.floor(random() * from.length), 1);

  const base = guards(circuit.rooms[room], visit.seed).reduce((total, id) => total + ENEMIES[id].parts, 0);
  const parts = base * sessionClass.parts * (today.parts ?? 1) * (treasure ? 2 : 1);

  const unfound = circuit.loot.filter((id) => !(id in found.items) && !found.merged.includes(id));
  const chance = boss || treasure ? 1 : sessionClass.dropChance + (today.dropBonus ?? 0);
  const items: ItemId[] = [];
  for (let i = 0; i < sessionClass.drops; i++) if (random() < chance) items.push(...pick(unfound));

  const unseen = CREATURES.filter((c) => c.circuit === circuit.id && !found.creatures.includes(c.id));
  const appears = today.creatureAlways || random() < CREATURE_CHANCE;
  const [creature] = appears ? pick(unseen) : [];

  return { parts: Math.max(1, Math.round(parts)), items, creature: creature?.id ?? null };
}
