import type { Enemy, Move } from './enemies.ts';
import type { Card } from './items.ts';

export const PLAYER_HEALTH = 32;
export const CHARGE_PER_TURN = 3;
export const HAND_SIZE = 5;

/** Returns a number from 0 up to 1, like Math.random. Tests pass their own. */
export type Random = () => number;

export type Opponent = { enemy: Enemy; health: number; block: number };

export type Fight = {
  opponents: Opponent[];
  health: number;
  block: number;
  charge: number;
  turn: number;
  drawPile: Card[];
  hand: Card[];
  discard: Card[];
  result: 'fighting' | 'won' | 'lost';
};

export function startFight(deck: Card[], enemies: Enemy[], random: Random): Fight {
  return draw(
    {
      opponents: enemies.map((enemy) => ({ enemy, health: enemy.health, block: 0 })),
      health: PLAYER_HEALTH,
      block: 0,
      charge: CHARGE_PER_TURN,
      turn: 1,
      drawPile: shuffle(deck, random),
      hand: [],
      discard: [],
      result: 'fighting',
    },
    HAND_SIZE,
    random,
  );
}

export function nextMove(fight: Fight, { enemy }: Opponent): Move {
  return enemy.moves[(fight.turn - 1) % enemy.moves.length];
}

/** The chosen target, or the first enemy still standing if that one is already beaten. */
export function validTarget(fight: Fight, chosen: number): number {
  if (fight.opponents[chosen]?.health > 0) return chosen;
  return fight.opponents.findIndex((opponent) => opponent.health > 0);
}

export function partsDropped(fight: Fight): number {
  return fight.opponents.reduce((total, { enemy }) => total + enemy.parts, 0);
}

export function canPlay(fight: Fight, card: Card): boolean {
  return fight.result === 'fighting' && card.cost <= fight.charge;
}

export function playCard(fight: Fight, handIndex: number, chosen: number, random: Random): Fight {
  const card = fight.hand[handIndex];
  if (!card || !canPlay(fight, card)) return fight;

  const target = validTarget(fight, chosen);
  const opponents = fight.opponents.map((opponent, index) =>
    card.hitsAll || index === target
      ? { ...opponent, ...takeHit(opponent.health, opponent.block, card.damage ?? 0) }
      : opponent,
  );
  const played: Fight = {
    ...fight,
    opponents,
    block: fight.block + (card.block ?? 0),
    charge: fight.charge - card.cost,
    hand: fight.hand.filter((_, index) => index !== handIndex),
    result: opponents.every((opponent) => opponent.health === 0) ? 'won' : 'fighting',
  };
  // The played card is discarded after drawing, so a draw card can't draw itself again.
  const drawn = draw(played, card.draw ?? 0, random);
  return { ...drawn, discard: [...drawn.discard, card] };
}

/** Every enemy still standing makes its move, then the player gets a fresh hand. */
export function endTurn(fight: Fight, random: Random): Fight {
  if (fight.result !== 'fighting') return fight;

  let you = { health: fight.health, block: fight.block };
  const opponents = fight.opponents.map((opponent) => {
    if (opponent.health === 0) return opponent;
    const move = nextMove(fight, opponent);
    you = takeHit(you.health, you.block, move.damage ?? 0);
    return { ...opponent, block: move.block ?? 0 };
  });
  if (you.health === 0) return { ...fight, health: 0, block: 0, result: 'lost' };

  return draw(
    {
      ...fight,
      opponents,
      health: you.health,
      block: 0,
      charge: CHARGE_PER_TURN,
      turn: fight.turn + 1,
      hand: [],
      discard: [...fight.discard, ...fight.hand],
    },
    HAND_SIZE,
    random,
  );
}

function takeHit(health: number, block: number, damage: number) {
  const absorbed = Math.min(block, damage);
  return { health: Math.max(0, health - (damage - absorbed)), block: block - absorbed };
}

function draw(fight: Fight, count: number, random: Random): Fight {
  let { drawPile, discard } = fight;
  const hand = [...fight.hand];
  for (let i = 0; i < count; i++) {
    if (drawPile.length === 0) {
      drawPile = shuffle(discard, random);
      discard = [];
    }
    if (drawPile.length === 0) break;
    hand.push(drawPile[0]);
    drawPile = drawPile.slice(1);
  }
  return { ...fight, drawPile, discard, hand };
}

function shuffle(cards: Card[], random: Random): Card[] {
  const shuffled = [...cards];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}
