// What the fight tests share.

import type { Effect, Perk } from '../../src/game/fight/effects.ts';
import type { Enemy } from '../../src/game/fight/enemies.ts';
import { type Fight, playCard, startFight } from '../../src/game/fight/fight.ts';
import { playTurn } from '../../src/game/fight/turns.ts';
import type { Card } from '../../src/game/items/items.ts';
import { seeded } from './seeded.ts';

export const random = seeded(1);

// Plain enemies that can always hit you, without a type's extras getting in the way: a void enemy only
// reacts to shock and chill, and a support's attacks work from anywhere.
export const enemy = (changes: Partial<Enemy> = {}): Enemy => ({
  id: 'test', name: 'Test', role: 'support', type: 'void', health: 40, moves: [{ name: 'Hit', damage: 8 }], ...changes,
});

export const card = (...effects: Effect[]): Card => ({ id: 'test', name: 'Test', cost: 1, effects });
export const perk = (when: Perk['when'], effects: Effect[], every?: number): Perk => ({ name: 'Perk', when, effects, every });

export type Options = Partial<Fight> & { enemies?: Enemy[]; withPerks?: Perk[] };

export function handOf(hand: Card[], { enemies = [enemy(), enemy()], withPerks, ...changes }: Options = {}): Fight {
  const fight = startFight({ deck: [], perks: withPerks, enemies, maxHealth: 32 }, random);
  return { ...fight, hand, ...changes };
}

/** Only the moves of enemies, without what props and traps did. */
export const enemySteps = ({ steps }: ReturnType<typeof playTurn>) => steps.filter((step) => 'enemy' in step);

export const withFirst = (fight: Fight, changes: Partial<Fight['opponents'][0]>): Fight => ({
  ...fight,
  opponents: fight.opponents.map((opponent, i) => (i === 0 ? { ...opponent, ...changes } : opponent)),
});

export const healths = (fight: Fight) => fight.opponents.map(({ health }) => health);
export const play = (fight: Fight) => playCard(fight, 0, random);
