import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { CIRCUITS, enemiesFor } from '../src/game/circuits.ts';
import { ENEMIES } from '../src/game/enemies.ts';
import { canPlay, endTurn, type Fight, nextMove, playCard, startFight, step, validTarget } from '../src/game/fight.ts';
import { buildDeck, type Card, maxHealth, STARTING_ITEMS, STARTING_LOADOUT } from '../src/game/items.ts';
import { seeded } from './seeded.ts';

const SENTRY = ENEMIES.sentry;
const BUG = ENEMIES['spark-bug'];
const random = seeded(1);

const card = (stats: Partial<Card>): Card => ({ id: 'test', name: 'Test', cost: 1, ...stats });

function handOf(cards: Card[], changes: Partial<Fight> = {}, slick = false): Fight {
  const fight = startFight({ deck: [], enemies: [SENTRY, BUG], maxHealth: 32, slick }, random);
  return { ...fight, hand: cards, ...changes };
}

const withFirst = (fight: Fight, changes: Partial<Fight['opponents'][0]>): Fight => ({
  ...fight,
  opponents: [{ ...fight.opponents[0], ...changes }, fight.opponents[1]],
});

const healths = (fight: Fight) => fight.opponents.map(({ health }) => health);

describe('cards', () => {
  test('damage goes through block first, unless the card pierces', () => {
    const blocking = (stats: Partial<Card>) => withFirst(handOf([card(stats)]), { block: 4 });
    assert.equal(healths(playCard(blocking({ damage: 6 }), 0, 0, random))[0], SENTRY.health - 2);
    const pierced = playCard(blocking({ damage: 6, pierce: true }), 0, 0, random);
    assert.equal(healths(pierced)[0], SENTRY.health - 6);
    assert.equal(pierced.opponents[0].block, 4);
  });

  test('repeated hits, sweeps and chosen targets land where they should', () => {
    assert.deepEqual(healths(playCard(handOf([card({ damage: 3, hits: 3 })]), 0, 1, random)), [SENTRY.health, BUG.health - 9]);
    assert.deepEqual(healths(playCard(handOf([card({ damage: 16, hitsAll: true })]), 0, 0, random)), [SENTRY.health - 16, 0]);
  });

  test('a beaten target passes the hit to the next enemy', () => {
    const fight = withFirst(handOf([card({ damage: 5 })]), { health: 0 });
    assert.equal(validTarget(fight, 0), 1);
    assert.deepEqual(healths(playCard(fight, 0, 0, random)), [0, BUG.health - 5]);
  });

  test('a card that costs too much cannot be played', () => {
    const fight = handOf([card({ damage: 5 })], { charge: 0 });
    assert.equal(canPlay(fight, fight.hand[0]), false);
    assert.equal(playCard(fight, 0, 0, random), fight);
  });

  test('healing stops at full health and charge cards pay back', () => {
    const fight = playCard(handOf([card({ heal: 9, charge: 2 })], { health: 28 }), 0, 0, random);
    assert.equal(fight.health, 32);
    assert.equal(fight.charge, 4);
  });

  test('drawing reshuffles the discard pile without the card being played', () => {
    const scan = card({ draw: 2 });
    const other = card({ id: 'other' });
    const fight = playCard(handOf([scan], { discard: [other] }), 0, 0, random);
    assert.deepEqual(fight.hand, [other]);
    assert.deepEqual(fight.discard, [scan]);
  });
});

describe('turns', () => {
  test('block softens the enemy moves, then runs out', () => {
    const after = endTurn(playCard(handOf([card({ block: 5 })]), 0, 0, random), random);
    assert.equal(after.health, 32 - (8 + 4 - 5));
    assert.equal(after.block, 0);
    assert.equal(after.charge, 3);
    assert.equal(nextMove(after, after.opponents[0]).name, 'Shield up');
  });

  test('weaken lowers one move only', () => {
    const weak = playCard(handOf([card({ weaken: 5 })]), 0, 0, random);
    assert.equal(nextMove(weak, weak.opponents[0]).damage, 3);
    assert.equal(endTurn(weak, random).opponents[0].weaken, 0);
  });

  test('burn hurts every turn, shrinks, and can win the fight', () => {
    const lit = endTurn(playCard(handOf([card({ burn: 3 })]), 0, 0, random), random);
    assert.equal(lit.opponents[0].health, SENTRY.health - 3);
    assert.equal(lit.opponents[0].burn, 2);
    const nearly = withFirst(handOf([]), { health: 2, burn: 2 });
    const last = { ...nearly, opponents: [nearly.opponents[0]] };
    assert.equal(endTurn(last, random).result, 'won');
  });

  test('beaten enemies do nothing', () => {
    const fight = withFirst(handOf([]), { health: 0 });
    assert.equal(endTurn(fight, random).health, 32 - 4);
  });

  test('on slick floors, stepping out of an aim halves the hit', () => {
    const fight = handOf([], {}, true);
    const aimed = { ...fight, opponents: fight.opponents.map((o) => ({ ...o, aim: 'left' as const })) };
    assert.equal(nextMove(aimed, aimed.opponents[0]).damage, 8);
    const moved = step(aimed);
    assert.equal(moved.charge, 2);
    assert.equal(nextMove(moved, moved.opponents[0]).damage, 4);
    const normal = handOf([]);
    assert.equal(step(normal), normal, 'there is no stepping on normal floors');
  });

  test('health at zero ends the fight', () => {
    assert.equal(endTurn(handOf([], { health: 12 }), random).result, 'lost');
    const nearly = withFirst(handOf([card({ damage: 50, hitsAll: true })]), { health: 6 });
    assert.equal(playCard(nearly, 0, 0, random).result, 'won');
  });

  test('no cards are lost or copied over a long fight', () => {
    const deck = buildDeck(STARTING_ITEMS, STARTING_LOADOUT);
    let fight = startFight({ deck, enemies: [{ ...SENTRY, health: 9999 }], maxHealth: 999 }, random);
    for (let turn = 0; turn < 10; turn++) {
      while (fight.hand.some((c) => canPlay(fight, c))) {
        fight = playCard(fight, fight.hand.findIndex((c) => canPlay(fight, c)), 0, random);
      }
      fight = endTurn(fight, random);
    }
    assert.equal(fight.drawPile.length + fight.hand.length + fight.discard.length, deck.length);
  });
});

describe('the first room', () => {
  test('rewards blocking the big hit', () => {
    const watchful = winRate(true);
    const reckless = winRate(false);
    console.log(`starter deck wins: ${watchful}% when blocking, ${reckless}% when only attacking`);
    assert.ok(watchful >= 90, `blocking wins ${watchful}%`);
    assert.ok(reckless <= 50, `only attacking wins ${reckless}%`);
  });
});

function winRate(blocks: boolean) {
  const rounds = 1000;
  let wins = 0;
  for (let seed = 1; seed <= rounds; seed++) {
    if (autoPlay(seeded(seed), blocks).result === 'won') wins++;
  }
  return Math.round((wins / rounds) * 100);
}

/** Draws first, then attacks. With `blocks` it blocks before a hard hit; without, never. */
function autoPlay(random: () => number, blocks: boolean): Fight {
  const deck = buildDeck(STARTING_ITEMS, STARTING_LOADOUT);
  const enemies = enemiesFor(CIRCUITS[0], 0, 'charge', 0);
  const health = maxHealth(STARTING_ITEMS, STARTING_LOADOUT);
  let fight = startFight({ deck, enemies, maxHealth: health }, random);
  while (fight.result === 'fighting') {
    const incoming = fight.opponents
      .filter((opponent) => opponent.health > 0)
      .reduce((total, opponent) => total + (nextMove(fight, opponent).damage ?? 0), 0);
    const value = (card: Card) => {
      if (!canPlay(fight, card)) return -1;
      if (card.draw) return 100;
      if (card.block) return !blocks ? -1 : incoming - fight.block >= 7 ? 20 : 1;
      return card.damage ?? 0;
    };
    const best = fight.hand.reduce((a, b, i) => (value(b) > value(fight.hand[a]) ? i : a), 0);
    fight =
      fight.hand.length > 0 && value(fight.hand[best]) >= 0
        ? playCard(fight, best, 1, random)
        : endTurn(fight, random);
  }
  return fight;
}
