// Effects that stay on someone for a while. To add one, add an entry to STATUSES: cards, item
// effects, enemy moves, the fight and the item pages all read it from here.

export type Status = {
  name: string;
  /** Who gets it when a card or an item's effect gives it. */
  goesOn: 'enemy' | 'you';
  /** How it reads on a card, such as "burn 3". */
  text: (amount: number) => string;
  help: string;
  /** Whether enhancing an item raises it. */
  grows: boolean;
  /** Changes each hit its holder deals or takes. */
  dealing?: (damage: number, amount: number) => number;
  taking?: (damage: number, amount: number) => number;
  /** Changes the block its holder gets. */
  blocking?: (block: number, amount: number) => number;
  /** Damage an attacker gets back. */
  strikesBack?: (amount: number) => number;
  /** Whether its holder is frozen. */
  freezes?: (amount: number) => boolean;
  /** Runs after its holder's turn. Without it, the status lasts for the whole fight. */
  afterTurn?: (amount: number) => { left: number; damage?: number };
};

const FREEZES_AT = 10;

const define = <T extends string>(statuses: Record<T, Status>) => statuses;

export const STATUSES = define({
  burn: {
    name: 'Burn',
    goesOn: 'enemy',
    text: (n) => `burn ${n}`,
    help: 'Deals this much damage after each turn, ignoring block. Then it drops by half.',
    grows: true,
    afterTurn: (n) => ({ left: Math.floor(n / 2), damage: n }),
  },
  poison: {
    name: 'Poison',
    goesOn: 'enemy',
    text: (n) => `poison ${n}`,
    help: 'Deals this much damage after each turn, ignoring block. Then it drops by only 1.',
    grows: true,
    afterTurn: (n) => ({ left: n - 1, damage: n }),
  },
  shock: {
    name: 'Shock',
    goesOn: 'enemy',
    text: (n) => `shock ${n}`,
    help: 'Every hit on someone shocked deals this much more. It drops by half each turn.',
    grows: true,
    taking: (damage, n) => damage + n,
    afterTurn: (n) => ({ left: Math.floor(n / 2) }),
  },
  chill: {
    name: 'Chill',
    goesOn: 'enemy',
    text: (n) => `chill ${n}`,
    help: `Builds up. At ${FREEZES_AT}, an enemy freezes and skips its move. If you freeze, you have 2 less charge for a turn.`,
    grows: true,
    freezes: (n) => n >= FREEZES_AT,
    afterTurn: (n) => ({ left: n >= FREEZES_AT ? n - FREEZES_AT : n }),
  },
  rust: {
    name: 'Rust',
    goesOn: 'enemy',
    text: (n) => `rust ${n}`,
    help: 'Every bit of block someone rusty gets is this much smaller. It drops by 1 each turn.',
    grows: true,
    blocking: (block, n) => block - n,
    afterTurn: (n) => ({ left: n - 1 }),
  },
  weaken: {
    name: 'Weaken',
    goesOn: 'enemy',
    text: (n) => `weaken ${n}`,
    help: 'Lowers the damage of every hit by this much for one turn.',
    grows: true,
    dealing: (damage, n) => damage - n,
    afterTurn: () => ({ left: 0 }),
  },
  power: {
    name: 'Power',
    goesOn: 'you',
    text: (n) => `+${n} power`,
    help: 'Every hit deals this much more damage for the rest of the fight.',
    grows: false,
    dealing: (damage, n) => damage + n,
  },
  thorns: {
    name: 'Thorns',
    goesOn: 'you',
    text: (n) => `+${n} thorns`,
    help: 'Whoever attacks takes this much damage back, for the rest of the fight.',
    grows: true,
    strikesBack: (n) => n,
  },
  keep: {
    name: 'Keep block',
    goesOn: 'you',
    text: (n) => `keep ${n} block`,
    help: 'Up to this much unused block stays with you each turn, for the rest of the fight.',
    grows: true,
  },
  echo: {
    name: 'Echo',
    goesOn: 'you',
    text: (n) => (n === 1 ? 'next card plays twice' : `next ${n} cards play twice`),
    help: 'The next card you play happens twice for the price of one.',
    grows: false,
  },
});

export type StatusId = keyof typeof STATUSES;

/** The statuses someone has, with the amount of each. */
export type Statuses = Partial<Record<StatusId, number>>;

const listed = (statuses: Statuses) =>
  (Object.entries(statuses) as [StatusId, number][])
    .filter(([, amount]) => amount > 0)
    .map(([id, amount]) => ({ id, amount, status: STATUSES[id] as Status }));

export function addStatuses(statuses: Statuses, added: Statuses): Statuses {
  const sum = { ...statuses };
  for (const { id, amount } of listed(added)) sum[id] = (sum[id] ?? 0) + amount;
  return sum;
}

/** What a hit really does once the statuses on both sides are counted. */
export function hitDamage(damage: number, attacker: Statuses, defender: Statuses): number {
  let total = damage;
  for (const { amount, status } of listed(attacker)) total = status.dealing?.(total, amount) ?? total;
  for (const { amount, status } of listed(defender)) total = status.taking?.(total, amount) ?? total;
  return Math.max(0, total);
}

/** The block someone really gets. */
export const blockGained = (block: number, holder: Statuses) =>
  Math.max(0, listed(holder).reduce((left, { amount, status }) => status.blocking?.(left, amount) ?? left, block));

export const damageBack = (defender: Statuses) =>
  listed(defender).reduce((sum, { amount, status }) => sum + (status.strikesBack?.(amount) ?? 0), 0);

export const isFrozen = (statuses: Statuses) =>
  listed(statuses).some(({ amount, status }) => status.freezes?.(amount));

/** Wears statuses down after their holder's turn. */
export function afterTurn(statuses: Statuses): { statuses: Statuses; damage: number } {
  const next: Statuses = {};
  let damage = 0;
  for (const { id, amount, status } of listed(statuses)) {
    const after = status.afterTurn?.(amount) ?? { left: amount };
    if (after.left > 0) next[id] = after.left;
    damage += after.damage ?? 0;
  }
  return { statuses: next, damage };
}

/** Short labels such as "Burn 3", for the fight screen. */
export const statusLabels = (statuses: Statuses): string[] =>
  listed(statuses).map(({ amount, status }) => `${status.name} ${amount}`);
