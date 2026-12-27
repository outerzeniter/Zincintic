// Everything a card or an item can do. Effects that last, such as burn, are in statuses.ts.
//
// To add an effect that happens at once, add an entry to INSTANT. To add a moment that sets off an
// item's own effect, add it to TRIGGERS and call `fire` for it in fight.ts.

import { drawCards, gainBlock, healPlayer, hitEnemies, putStatus } from './actions.ts';
import type { Fight, Random } from './fight.ts';
import { delay as delayTarget, rush as rushAhead } from './order.ts';
import { STATUSES, type StatusId } from './statuses.ts';
import { cleanStatuses } from './synthesis.ts';

export type Effect = {
  type: EffectId;
  amount: number;
  /** Reaches every enemy instead of only the target. */
  all?: boolean;
  /** How many times damage lands. Once if left out. */
  times?: number;
  /** Damage that ignores block. */
  pierce?: boolean;
  /** How far it gets. Anywhere you can see if left out. Cards get this from their item's class. */
  reach?: Reach;
};

/** Close and long are for melee, 1 and 2 tiles. Far needs a line that no solid prop stands on. See aim.ts. */
export type Reach = 'close' | 'long' | 'far';

type EffectRules = {
  name: string;
  text: (effect: Effect) => string;
  /** Explains the effect on item pages. Left out when the text already says it all. */
  help?: string;
  /** Whether enhancing an item raises it. */
  grows: boolean;
  apply: (fight: Fight, effect: Effect, random: Random) => Fight;
};

const toAll = (effect: Effect) => (effect.all ? ' to all' : '');

const INSTANT = {
  damage: {
    name: 'Damage',
    text: (effect) =>
      `${effect.amount}${effect.times ? ` × ${effect.times}` : ''} damage${toAll(effect)}` +
      (effect.pierce ? ', ignores block' : ''),
    grows: true,
    apply: hitEnemies,
  },
  block: {
    name: 'Block',
    text: ({ amount }) => `${amount} block`,
    help: 'Stops this much damage. What is left is gone when your next turn starts.',
    grows: true,
    apply: (fight, { amount }) => gainBlock(fight, amount),
  },
  heal: {
    name: 'Heal',
    text: ({ amount }) => `heal ${amount}`,
    grows: true,
    apply: (fight, { amount }) => healPlayer(fight, amount),
  },
  draw: {
    name: 'Draw',
    text: ({ amount }) => `draw ${amount}`,
    help: 'Take this many more cards from your deck.',
    grows: false,
    apply: (fight, { amount }, random) => drawCards(fight, amount, random),
  },
  charge: {
    name: 'Charge',
    text: ({ amount }) => `+${amount} charge`,
    help: 'More charge to spend on cards this turn.',
    grows: false,
    apply: (fight, { amount }) => ({ ...fight, charge: fight.charge + amount }),
  },
  cleanse: {
    name: 'Cleanse',
    text: ({ amount }) => `cleanse ${amount}`,
    help: 'Takes this much off your burn, poison, chill, shock and rust.',
    grows: true,
    apply: (fight, { amount }) => ({ ...fight, statuses: cleanStatuses(fight.statuses, amount) }),
  },
  delay: {
    name: 'Delay',
    text: ({ amount }) => `delay ${amount}`,
    help: 'The target drops this many places in the turn order. Behind you, it waits until your next turn is over. It has to act before it can be held back again.',
    grows: false,
    apply: (fight, { amount }) => delayTarget(fight, amount),
  },
  rush: {
    name: 'Rush',
    text: ({ amount }) => `rush ${amount}`,
    help: 'You move up this many places in the turn order. The enemies you pass wait until your next turn is over.',
    grows: false,
    apply: (fight, { amount }) => rushAhead(fight, amount),
  },
} satisfies Record<string, EffectRules>;

export type EffectId = keyof typeof INSTANT | StatusId;

export function effectRules(type: EffectId): EffectRules {
  if (type in INSTANT) return INSTANT[type as keyof typeof INSTANT];
  const id = type as StatusId;
  const { name, text, help, grows, goesOn } = STATUSES[id];
  return {
    name,
    text: (effect) => text(effect.amount) + toAll(effect),
    help,
    grows,
    apply: (fight, effect) => putStatus(fight, id, effect, goesOn),
  };
}

type Options = Omit<Effect, 'type' | 'amount'>;

const maker =
  (type: EffectId) =>
  (amount: number, options: Options = {}): Effect => ({ type, amount, ...options });

// Short ways to write effects in the item list, such as damage(6, { all: true }).
export const damage = maker('damage');
export const block = maker('block');
export const heal = maker('heal');
export const draw = maker('draw');
export const charge = maker('charge');
export const burn = maker('burn');
export const weaken = maker('weaken');
export const shock = maker('shock');
export const poison = maker('poison');
export const chill = maker('chill');
export const rust = maker('rust');
export const power = maker('power');
export const thorns = maker('thorns');
export const keep = maker('keep');
export const echo = maker('echo');
export const cleanse = maker('cleanse');
export const delay = maker('delay');
export const rush = maker('rush');

/** Whether an effect does something to enemies, and not to you. */
export const isOnEnemy = ({ type }: Effect) =>
  type === 'damage' || type === 'delay' || (type in STATUSES && STATUSES[type as StatusId].goesOn === 'enemy');

const sentence = (text: string) => text[0].toUpperCase() + text.slice(1);

/** Such as "7 damage, burn 2". */
export const describeEffects = (effects: Effect[]) =>
  sentence(effects.map((effect) => effectRules(effect.type).text(effect)).join(', '));

/** Raises an effect for an item that was enhanced this many times. */
export function enhance(effect: Effect, times: number): Effect {
  if (!effectRules(effect.type).grows) return effect;
  const grown = Math.round(effect.amount * (1 + 0.2 * times));
  // Rounding would hide some steps, so anything that isn't tiny grows by at least 1 each time.
  const least = effect.amount >= 4 ? effect.amount + times : effect.amount;
  return { ...effect, amount: Math.max(grown, least) };
}

/** The moments that can set off an item's own effect, and how they read with and without a count. */
export const TRIGGERS = {
  fightStart: { each: 'When a fight starts', every: (nth: string) => `Every ${nth} fight` },
  turnStart: { each: 'At the start of each turn', every: (nth: string) => `Every ${nth} turn` },
  turnEnd: {
    each: 'At the end of each turn',
    every: (nth: string) => `At the end of every ${nth} turn`,
  },
  /** Playing a card that deals damage. */
  attack: { each: 'Each attack card', every: (nth: string) => `Every ${nth} attack card` },
  /** Playing any other card. */
  support: { each: 'Each non-attack card', every: (nth: string) => `Every ${nth} non-attack card` },
  beaten: { each: 'When you beat an enemy', every: (nth: string) => `Every ${nth} enemy you beat` },
  hurt: {
    each: 'After an enemy turn that hurt you',
    every: (nth: string) => `After every ${nth} enemy turn that hurt you`,
  },
};

export type Trigger = keyof typeof TRIGGERS;

/** An effect an item has on its own, without playing a card. */
export type Perk = {
  name: string;
  when: Trigger;
  /** Only every so many times, such as every 3rd attack. */
  every?: number;
  effects: Effect[];
};

const ORDINALS: Record<number, string> = { 2: '2nd', 3: '3rd', 4: '4th', 5: '5th' };

/** Such as "Every 3rd attack card: burn 2." */
export function describePerk({ when, every, effects }: Perk): string {
  const { each, every: counted } = TRIGGERS[when];
  const moment = every ? counted(ORDINALS[every] ?? `${every}th`) : each;
  const what = effects.map((effect) => effectRules(effect.type).text(effect)).join(', ');
  return `${moment}: ${what}.`;
}

export type Keyword = { type: EffectId; name: string; help: string };

/** Explanations for the effects a player may not know, each listed once. */
export function keywords(effects: Effect[]): Keyword[] {
  return [...new Set(effects.map(({ type }) => type))].flatMap((type) => {
    const { name, help } = effectRules(type);
    return help ? [{ type, name, help }] : [];
  });
}
