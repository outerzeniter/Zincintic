// Special parts for upgrading items. Wire and capacitors turn up in every Circuit, the others only
// in their own. To add one, add an entry here and a picture in src/art/materials.ts.

import { CIRCUITS, type CircuitId } from '../world/circuits.ts';
import { type ItemId, ITEMS, levelOf, type UpgradeKind, type Upgrades } from './items.ts';

export type MaterialId =
  | 'wire' | 'capacitor' | 'solder' | 'resistor' | 'coolant' | 'thermal-paste' | 'bio-gel' | 'photodiode'
  | 'dark-fiber' | 'flash-chip';

export type Material = {
  id: MaterialId;
  name: string;
  text: string;
  /** The only Circuit it is found in. Left out for the ones found everywhere. */
  circuit?: CircuitId;
  /** The kind of upgrade it is for. */
  usedFor: UpgradeKind;
  /** How many turn up for each part that a room holds, on average. */
  rate: number;
};

export const MATERIALS: Material[] = [
  { id: 'wire', name: 'Wire', text: 'Copper, mostly untangled.', usedFor: 'enhance', rate: 0.09 },
  { id: 'capacitor', name: 'Capacitor', text: 'Holds a charge and a grudge.', usedFor: 'add', rate: 0.09 },
  { id: 'solder', name: 'Solder', text: 'Melts, sets, and never lets go.', circuit: 'starter', usedFor: 'enhance', rate: 0.045 },
  { id: 'resistor', name: 'Resistor', text: 'It would rather not.', circuit: 'starter', usedFor: 'add', rate: 0.04 },
  { id: 'coolant', name: 'Coolant', text: 'Blue, cold, and not a drink.', circuit: 'coolant', usedFor: 'enhance', rate: 0.045 },
  { id: 'thermal-paste', name: 'Thermal paste', text: 'A pea-sized amount is plenty.', circuit: 'coolant', usedFor: 'add', rate: 0.04 },
  { id: 'bio-gel', name: 'Bio-gel', text: 'Grows its own connections.', circuit: 'garden', usedFor: 'enhance', rate: 0.045 },
  { id: 'photodiode', name: 'Photodiode', text: 'Turns toward the light, like a leaf.', circuit: 'garden', usedFor: 'add', rate: 0.04 },
  { id: 'dark-fiber', name: 'Dark fiber', text: 'Laid years ago and never lit.', circuit: 'dark', usedFor: 'enhance', rate: 0.045 },
  { id: 'flash-chip', name: 'Flash chip', text: 'It remembers what you forgot.', circuit: 'dark', usedFor: 'add', rate: 0.04 },
];

/** How many of each material someone has, or something costs. */
export type Materials = Partial<Record<MaterialId, number>>;

export const materialById = (id: MaterialId) => MATERIALS.find((material) => material.id === id)!;

export const listMaterials = (materials: Materials) =>
  MATERIALS.flatMap((material) => {
    const count = materials[material.id] ?? 0;
    return count > 0 ? [{ material, count }] : [];
  });

export function addMaterials(owned: Materials, added: Materials, times: 1 | -1 = 1): Materials {
  const sum = { ...owned };
  for (const { material, count } of listMaterials(added)) {
    sum[material.id] = (sum[material.id] ?? 0) + count * times;
  }
  return sum;
}

export const foundIn = (circuit: CircuitId) =>
  MATERIALS.filter((material) => !material.circuit || material.circuit === circuit);

/** The Circuit an item comes from. Evolved items count as coming from where their first half does. */
export function homeOf(id: ItemId): CircuitId {
  const { from } = ITEMS[id];
  if (from) return homeOf(from[0]);
  return CIRCUITS.find(({ loot }) => loot.includes(id))?.id ?? CIRCUITS[0].id;
}

export type Cost = { parts: number; materials: Materials };

// With these costs, 'npm test' checks that finishing the game takes more than 65 hours of studying.
// Upgrades cost 20, 80, 180, 320 and 500 parts.
const FIRST_UPGRADE = 20;
/** One wire or capacitor for this many parts. */
const PARTS_PER_MATERIAL = 15;
/** From this level on, upgrades also need a material from the item's own Circuit, 2 more each time. */
const CIRCUIT_MATERIAL_FROM = 3;
const CIRCUIT_MATERIALS = 2;

/** What the next upgrade of this kind costs. */
export function upgradeCost(id: ItemId, upgrades: Upgrades, kind: UpgradeKind): Cost {
  const level = levelOf(upgrades);
  const parts = FIRST_UPGRADE * level ** 2;
  const materials: Materials = {};
  for (const { id: material, circuit, usedFor } of foundIn(homeOf(id))) {
    if (usedFor !== kind) continue;
    const count = circuit ? CIRCUIT_MATERIALS * (level - CIRCUIT_MATERIAL_FROM + 1) : Math.floor(parts / PARTS_PER_MATERIAL);
    if (count > 0) materials[material] = count;
  }
  return { parts, materials };
}

export const canAfford = (owned: Cost, cost: Cost) =>
  owned.parts >= cost.parts &&
  listMaterials(cost.materials).every(({ material, count }) => (owned.materials[material.id] ?? 0) >= count);
