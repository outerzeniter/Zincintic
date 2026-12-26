import type { Enemy, Move } from './enemies.ts';
import type { Card } from './items.ts';

export const CHARGE_PER_TURN = 3;
export const HAND_SIZE = 5;
export const STEP_COST = 1;

/** Returns a number from 0 up to 1, like Math.random. Tests pass their own. */
export type Random = () => number;

export type Side = 'left' | 'right';

export type Opponent = {
  enemy: Enemy;
  health: number;
  block: number;
  /** Taken off the damage of its next move. */
  weaken: number;
  burn: number;
  /** The side its next move is aimed at. Only matters on slick floors. */
  aim: Side;
};

export type Fight = {
  opponents: Opponent[];
  health: number;
  maxHealth: number;
  block: number;
  charge: number;
  turn: number;
  drawPile: Card[];
  hand: Card[];
  discard: Card[];
  /** Where the player stands on slick floors, or null on normal ones. */
  side: Side | null;
  result: 'fighting' | 'won' | 'lost';
};

type Setup = { deck: Card[]; enemies: Enemy[]; maxHealth: number; slick?: boolean };

export function startFight({ deck, enemies, maxHealth, slick }: Setup, random: Random): Fight {
  return draw(
    {
      opponents: enemies.map((enemy) => ({
        enemy,
        health: enemy.health,
        block: 0,
        weaken: 0,
        burn: 0,
        aim: randomSide(random),
      })),
      health: maxHealth,
      maxHealth,
      block: 0,
      charge: CHARGE_PER_TURN,
      turn: 1,
      drawPile: shuffle(deck, random),
      hand: [],
      discard: [],
      side: slick ? 'left' : null,
      result: 'fighting',
    },
    HAND_SIZE,
    random,
  );
}

/** The enemy's next move, with the damage it will really do after weakening and dodging. */
export function nextMove(fight: Fight, { enemy, weaken, aim }: Opponent): Move {
  const move = enemy.moves[(fight.turn - 1) % enemy.moves.length];
  if (!move.damage) return move;
  const dodged = fight.side !== null && fight.side !== aim;
  const damage = Math.max(0, move.damage - weaken);
  return { ...move, damage: dodged ? Math.floor(damage / 2) : damage };
}

/** The chosen target, or the first enemy still standing if that one is already beaten. */
export function validTarget(fight: Fight, chosen: number): number {
  if (fight.opponents[chosen]?.health > 0) return chosen;
  return fight.opponents.findIndex((opponent) => opponent.health > 0);
}

export function canPlay(fight: Fight, card: Card): boolean {
  return fight.result === 'fighting' && card.cost <= fight.charge;
}

export function playCard(fight: Fight, handIndex: number, chosen: number, random: Random): Fight {
  const card = fight.hand[handIndex];
  if (!card || !canPlay(fight, card)) return fight;

  const target = validTarget(fight, chosen);
  const opponents = fight.opponents.map((opponent, index) =>
    opponent.health > 0 && (card.hitsAll || index === target) ? strike(opponent, card) : opponent,
  );
  const played: Fight = {
    ...fight,
    opponents,
    health: Math.min(fight.maxHealth, fight.health + (card.heal ?? 0)),
    block: fight.block + (card.block ?? 0),
    charge: fight.charge - card.cost + (card.charge ?? 0),
    hand: fight.hand.filter((_, index) => index !== handIndex),
    result: allBeaten(opponents) ? 'won' : 'fighting',
  };
  // The played card is discarded after drawing, so a draw card can't draw itself again.
  const drawn = draw(played, card.draw ?? 0, random);
  return { ...drawn, discard: [...drawn.discard, card] };
}

function strike(opponent: Opponent, card: Card): Opponent {
  let { health, block } = opponent;
  for (let hit = 0; hit < (card.hits ?? 1); hit++) {
    if (card.pierce) health = Math.max(0, health - (card.damage ?? 0));
    else ({ health, block } = takeHit(health, block, card.damage ?? 0));
  }
  return {
    ...opponent,
    health,
    block,
    weaken: opponent.weaken + (card.weaken ?? 0),
    burn: opponent.burn + (card.burn ?? 0),
  };
}

/** Moves to the other side of a slick floor. */
export function step(fight: Fight): Fight {
  if (!canStep(fight)) return fight;
  return {
    ...fight,
    side: fight.side === 'left' ? 'right' : 'left',
    charge: fight.charge - STEP_COST,
  };
}

export function canStep(fight: Fight): boolean {
  return fight.result === 'fighting' && fight.side !== null && fight.charge >= STEP_COST;
}

/** Every enemy still standing moves, burns tick down, then the player gets a fresh hand. */
export function endTurn(fight: Fight, random: Random): Fight {
  if (fight.result !== 'fighting') return fight;

  let you = { health: fight.health, block: fight.block };
  const opponents = fight.opponents.map((opponent) => {
    if (opponent.health === 0) return opponent;
    const move = nextMove(fight, opponent);
    you = takeHit(you.health, you.block, move.damage ?? 0);
    const healed = Math.min(opponent.enemy.health, opponent.health + (move.heal ?? 0));
    return {
      ...opponent,
      health: Math.max(0, healed - opponent.burn),
      block: move.block ?? 0,
      weaken: 0,
      burn: Math.max(0, opponent.burn - 1),
      aim: randomSide(random),
    };
  });
  if (you.health === 0) return { ...fight, health: 0, block: 0, result: 'lost' };
  if (allBeaten(opponents)) return { ...fight, opponents, health: you.health, result: 'won' };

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

const allBeaten = (opponents: Opponent[]) => opponents.every(({ health }) => health === 0);

const randomSide = (random: Random): Side => (random() < 0.5 ? 'left' : 'right');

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
