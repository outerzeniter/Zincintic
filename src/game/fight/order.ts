// Who acts when. The order is a line of everyone in the fight: whoever acts goes to the back of it.
// On your turn, enemies before 'you' act as soon as you end it, and the ones after you wait until
// your next turn is over too. Cards can move someone along the line.

import { canSee } from './board.ts';
import type { Fight } from './fight.ts';

/** The index of an enemy, or the player. */
export type Actor = number | 'you';

export const startOrder = (enemies: number): Actor[] => [
  ...Array.from({ length: enemies }, (_, index) => index),
  'you',
];

/** The enemies still standing, in the order they act. */
export const enemyOrder = ({ order, opponents }: Fight): number[] =>
  order.filter((actor): actor is number => actor !== 'you' && opponents[actor].health > 0);

/** Whether an enemy only acts after your next turn. */
export const isWaiting = ({ order }: Fight, enemy: number) => order.indexOf(enemy) > order.indexOf('you');

/** Skips the ones who are down, so a place in the line always counts. */
const standing = ({ order, opponents }: Fight) =>
  order.filter((actor) => actor === 'you' || opponents[actor].health > 0);

const letPass = (fight: Fight, order: Actor[], passed: Actor[]): Fight => ({
  ...fight,
  order,
  opponents: fight.opponents.map((opponent, index) =>
    passed.includes(index) ? { ...opponent, held: true } : opponent,
  ),
});

/** Moves the target back this many places. Nobody can be held behind you twice in a row. */
export function delay(fight: Fight, places: number): Fight {
  const order = standing(fight);
  const from = order.indexOf(fight.target);
  if (from < 0 || !canSee(fight, fight.opponents[fight.target].tile)) return fight;
  const you = order.indexOf('you');
  const last = fight.opponents[fight.target].held && from < you ? you - 1 : order.length - 1;
  const to = Math.max(from, Math.min(from + places, last));
  const line = order.filter((actor) => actor !== fight.target);
  line.splice(to, 0, fight.target);
  return letPass(fight, line, from < you && to >= you ? [fight.target] : []);
}

/** Moves you forward this many places, past enemies who weren't held already. */
export function rush(fight: Fight, places: number): Fight {
  const order = standing(fight);
  const from = order.indexOf('you');
  let to = from;
  const canPass = (actor: Actor) => actor !== 'you' && !fight.opponents[actor].held;
  while (to > 0 && from - to < places && canPass(order[to - 1])) to--;
  const line: Actor[] = order.filter((actor) => actor !== 'you');
  line.splice(to, 0, 'you');
  return letPass(fight, line, order.slice(to, from));
}
