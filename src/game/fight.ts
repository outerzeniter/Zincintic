import type { Card } from './items.ts';

export type Move = { name: string; damage?: number; block?: number };

export type Enemy = {
  id: string;
  name: string;
  health: number;
  /** Moves are used in order, then repeat, and the next one is always shown to the player. */
  moves: Move[];
  /** Parts dropped when it is beaten. */
  parts: number;
};

export const SENTRY: Enemy = {
  id: 'sentry',
  name: 'Sentry',
  health: 50,
  moves: [
    { name: 'Shock', damage: 9 },
    { name: 'Shield up', damage: 6, block: 5 },
    { name: 'Overload', damage: 17 },
  ],
  parts: 10,
};

export const PLAYER_HEALTH = 32;
export const CHARGE_PER_TURN = 3;
export const HAND_SIZE = 5;

/** Returns a number from 0 up to 1, like Math.random. Tests pass their own. */
export type Random = () => number;

export type Fight = {
  enemy: Enemy;
  enemyHealth: number;
  enemyBlock: number;
  health: number;
  block: number;
  charge: number;
  turn: number;
  drawPile: Card[];
  hand: Card[];
  discard: Card[];
  result: 'fighting' | 'won' | 'lost';
};

export function startFight(deck: Card[], enemy: Enemy, random: Random): Fight {
  return draw(
    {
      enemy,
      enemyHealth: enemy.health,
      enemyBlock: 0,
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

export function nextMove(fight: Fight): Move {
  return fight.enemy.moves[(fight.turn - 1) % fight.enemy.moves.length];
}

export function canPlay(fight: Fight, card: Card): boolean {
  return fight.result === 'fighting' && card.cost <= fight.charge;
}

export function playCard(fight: Fight, handIndex: number, random: Random): Fight {
  const card = fight.hand[handIndex];
  if (!card || !canPlay(fight, card)) return fight;

  const hit = takeHit(fight.enemyHealth, fight.enemyBlock, card.damage ?? 0);
  const played: Fight = {
    ...fight,
    enemyHealth: hit.health,
    enemyBlock: hit.block,
    block: fight.block + (card.block ?? 0),
    charge: fight.charge - card.cost,
    hand: fight.hand.filter((_, index) => index !== handIndex),
    result: hit.health === 0 ? 'won' : 'fighting',
  };
  // The played card is discarded after drawing, so a draw card can't draw itself again.
  const drawn = draw(played, card.draw ?? 0, random);
  return { ...drawn, discard: [...drawn.discard, card] };
}

/** The enemy makes its move, then the player starts a new turn with a fresh hand. */
export function endTurn(fight: Fight, random: Random): Fight {
  if (fight.result !== 'fighting') return fight;

  const move = nextMove(fight);
  const hit = takeHit(fight.health, fight.block, move.damage ?? 0);
  if (hit.health === 0) return { ...fight, health: 0, block: 0, result: 'lost' };

  return draw(
    {
      ...fight,
      health: hit.health,
      block: 0,
      enemyBlock: move.block ?? 0,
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
