// Two statuses on the same body can react and turn into something else. This works the same way on
// enemies and on the player. To add a reaction, add an entry to REACTIONS.

import { addStatuses, type Statuses, type StatusId } from './statuses.ts';

type Reaction = {
  name: string;
  /** The two statuses that react. Both are used up. */
  of: [StatusId, StatusId];
  text: string;
  /** Damage right away, ignoring block. */
  damage?: (first: number, second: number) => number;
  leaves?: (first: number, second: number) => Statuses;
};

export const REACTIONS: Reaction[] = [
  {
    name: 'Thermal shock',
    of: ['burn', 'chill'],
    text: 'Hot meets cold and cracks: deals both amounts as damage at once.',
    damage: (burn, chill) => burn + chill,
  },
  {
    name: 'Overheat',
    of: ['burn', 'shock'],
    text: 'The current feeds the fire: turns into burn, with the shock counted twice.',
    leaves: (burn, shock) => ({ burn: burn + shock * 2 }),
  },
  {
    name: 'Toxic smoke',
    of: ['burn', 'poison'],
    text: 'The poison boils: it stays, and the burn turns into weaken.',
    leaves: (burn, poison) => ({ poison, weaken: burn }),
  },
  {
    name: 'Superconductor',
    of: ['chill', 'shock'],
    text: 'Current runs free in the cold: turns into chill, with the shock counted twice.',
    leaves: (chill, shock) => ({ chill: chill + shock * 2 }),
  },
  {
    name: 'Corrosion',
    of: ['poison', 'shock'],
    text: 'The current eats inward: both add up as poison.',
    leaves: (poison, shock) => ({ poison: poison + shock }),
  },
  {
    name: 'Sludge',
    of: ['chill', 'poison'],
    text: 'The poison thickens: it stays, and the chill turns into weaken.',
    leaves: (chill, poison) => ({ poison, weaken: chill }),
  },
  {
    name: 'Thermite',
    of: ['burn', 'rust'],
    text: 'Rust burns white hot: deals the rust three times as damage at once, and the burn stays.',
    damage: (_burn, rust) => rust * 3,
    leaves: (burn) => ({ burn }),
  },
  {
    name: 'Metal fatigue',
    of: ['chill', 'rust'],
    text: 'Cold makes it snap: deals the rust twice as damage at once, and adds it to the chill.',
    damage: (_chill, rust) => rust * 2,
    leaves: (chill, rust) => ({ chill: chill + rust }),
  },
  {
    name: 'Electrolysis',
    of: ['shock', 'rust'],
    text: 'The current eats the metal: turns into rust, with the shock counted twice.',
    leaves: (shock, rust) => ({ rust: rust + shock * 2 }),
  },
  {
    name: 'Acid',
    of: ['poison', 'rust'],
    text: 'It eats through everything: turns into poison, with the rust counted twice.',
    leaves: (poison, rust) => ({ poison: poison + rust * 2 }),
  },
  {
    name: 'Broken spikes',
    of: ['thorns', 'rust'],
    text: 'The spikes snap off inward: the thorns are gone, and deal twice their amount as damage at once.',
    damage: (thorns) => thorns * 2,
  },
];

export type Mixed = { statuses: Statuses; damage: number; reactions: string[] };

/** Adds statuses to someone and lets them react. Every reaction leaves fewer that still can. */
export function mixStatuses(current: Statuses, added: Statuses): Mixed {
  let statuses = addStatuses(current, added);
  let damage = 0;
  const reactions: string[] = [];
  for (;;) {
    const reaction = REACTIONS.find(({ of }) => of.every((id) => statuses[id]));
    if (!reaction) return { statuses, damage, reactions };
    const [first, second] = reaction.of;
    const amounts = [statuses[first]!, statuses[second]!] as const;
    const { [first]: _first, [second]: _second, ...rest } = statuses;
    statuses = addStatuses(rest, reaction.leaves?.(...amounts) ?? {});
    damage += reaction.damage?.(...amounts) ?? 0;
    reactions.push(reaction.name);
  }
}

/** The five elements, which nobody wants on themselves. */
export const HARMFUL: StatusId[] = ['burn', 'poison', 'chill', 'shock', 'rust'];

export function cleanStatuses(statuses: Statuses, amount: number): Statuses {
  const cleaned = { ...statuses };
  for (const id of HARMFUL) cleaned[id] = Math.max(0, (cleaned[id] ?? 0) - amount);
  return cleaned;
}
