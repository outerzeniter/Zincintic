import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { canHit } from '../../src/game/fight/aim.ts';
import { distance, type Tile } from '../../src/game/fight/board.ts';
import { block, damage, delay, type Effect, rush } from '../../src/game/fight/effects.ts';
import { nextMove } from '../../src/game/fight/enemyMoves.ts';
import {
  canPlay, chooseTarget, type Fight, isAttack, isSeen, playCard, reachableTiles, startFight, step,
} from '../../src/game/fight/fight.ts';
import { isInDanger } from '../../src/game/fight/positions.ts';
import { endTurn, playTurn } from '../../src/game/fight/turns.ts';
import { type Card, equipment, STARTING_ITEMS, STARTING_LOADOUT, weaponReach } from '../../src/game/items/items.ts';
import { CIRCUITS } from '../../src/game/world/circuits.ts';
import { enemiesFor } from '../../src/game/world/guards.ts';
import { card, enemy, enemySteps, handOf, play, random, withFirst } from '../helpers/fight.ts';
import { seeded } from '../helpers/seeded.ts';

describe('turns', () => {
  test('each enemy moves in turn, and the steps lead to the same end', () => {
    const fight = handOf([], { enemies: [enemy({ moves: [{ name: 'A', damage: 3 }] }), enemy({ moves: [{ name: 'B', block: 4 }] })] });
    const { fight: end, ...turn } = playTurn(fight, seeded(5));
    assert.deepEqual(enemySteps({ ...turn, fight: end }).map((step) => [step.enemy, step.move.name, step.fight.health]), [[0, 'A', 29], [1, 'B', 29]]);
    assert.deepEqual(end, endTurn(fight, seeded(5)));
  });

  test('block softens the enemy moves, then runs out', () => {
    const after = endTurn(play(handOf([card(block(5))])), random);
    assert.equal(after.health, 32 - (8 + 8 - 5));
    assert.equal(after.block, 0);
    assert.equal(after.charge, 3);
  });

  test('beaten enemies do nothing', () => {
    const fight = play(withFirst(handOf([card(damage(5))]), { health: 1 }));
    assert.equal(endTurn(fight, random).health, 32 - 8);
  });

  test('health at zero ends the fight', () => {
    assert.equal(endTurn(handOf([], { health: 16 }), random).result, 'lost');
    assert.equal(endTurn(handOf([], { health: 3, statuses: { poison: 3 } }), random).result, 'lost');
    assert.equal(play(handOf([card(damage(50, { all: true }))])).result, 'won');
  });

  test('no cards are lost or copied over a long fight', () => {
    const { deck, perks } = equipment(STARTING_ITEMS, STARTING_LOADOUT);
    let fight = startFight({ deck, perks, enemies: [enemy({ health: 9999 })], maxHealth: 999 }, random);
    for (let turn = 0; turn < 10; turn++) {
      while (fight.hand.some((c) => canPlay(fight, c))) {
        fight = playCard(fight, fight.hand.findIndex((c) => canPlay(fight, c)), random);
      }
      fight = endTurn(fight, random);
    }
    assert.equal(fight.drawPile.length + fight.hand.length + fight.discard.length, deck.length);
  });
});

describe('turn order', () => {
  const three = (hand: Card[]) => handOf(hand, { enemies: [enemy(), enemy(), enemy()], health: 99 });

  test('enemies act in order, and those after you wait a turn', () => {
    const fight = three([card(delay(1))]);
    assert.deepEqual(fight.order, [0, 1, 2, 'you']);
    assert.deepEqual(play(fight).order, [1, 0, 2, 'you']);
    const late = play(three([card(delay(3))]));
    assert.deepEqual(late.order, [1, 2, 'you', 0]);
    const next = playTurn(late, random);
    assert.deepEqual(enemySteps(next).map((step) => step.enemy), [1, 2]);
    assert.deepEqual(next.fight.order, [0, 1, 2, 'you']);
    assert.deepEqual(enemySteps(playTurn(next.fight, random)).map((step) => step.enemy), [0, 1, 2]);
  });

  test('an enemy cannot be held back twice before it acts', () => {
    const held = endTurn(play(handOf([card(delay(1))], { enemies: [enemy()] })), random);
    assert.equal(held.health, 32);
    const again = play({ ...held, hand: [card(delay(1))] });
    assert.deepEqual(again.order, [0, 'you']);
    assert.deepEqual(play({ ...held, hand: [card(rush(1))] }).order, [0, 'you']);
    const acted = endTurn(again, random);
    assert.equal(acted.health, 24);
    assert.deepEqual(play({ ...acted, hand: [card(delay(1))] }).order, ['you', 0]);
  });

  test('rushing lets you act before the enemies you pass', () => {
    const fight = play(three([card(rush(2))]));
    assert.deepEqual(fight.order, [0, 'you', 1, 2]);
    assert.equal(endTurn(fight, random).health, 91);
  });

  test('beaten enemies do not count as a place', () => {
    const fight = withFirst(three([card(rush(1))]), { health: 0 });
    assert.deepEqual(play({ ...fight, target: 1 }).order, [1, 'you', 2]);
  });
});

test('the first room can be won with the starting gear', () => {
  const rounds = 1000;
  const won = Array.from({ length: rounds }, (_, seed) => autoPlay(seeded(seed + 1)).result === 'won').filter(Boolean);
  assert.ok(won.length / rounds >= 0.9, `wins ${won.length} of ${rounds}`);
});

/** Gets out of the way of big hits, or walks up to an enemy to reach it. Draws first, then attacks, and blocks before a hard hit. */
function autoPlay(random: () => number): Fight {
  const { deck, perks, maxHealth } = equipment(STARTING_ITEMS, STARTING_LOADOUT);
  const enemies = enemiesFor(CIRCUITS[0], 0, { room: 0, classId: 'charge', seed: 0 });
  let fight = startFight({ deck, perks, enemies, maxHealth, reach: weaponReach(STARTING_LOADOUT) }, random);
  while (fight.result === 'fighting') {
    const tile = safeTile(fight) ?? closerTile(fight);
    if (tile) {
      fight = step(fight, tile, random);
      continue;
    }
    const incoming = fight.opponents
      .filter((opponent) => opponent.health > 0)
      .map((opponent) => nextMove(fight, opponent))
      .reduce((total, { damage: hit = 0, misses }) => total + (misses ? 0 : hit), 0);
    const amount = (card: Card, type: Effect['type']) => card.effects.find((e) => e.type === type)?.amount ?? 0;
    const value = (card: Card) => {
      if (!canPlay(fight, card)) return -1;
      if (amount(card, 'draw')) return 100;
      if (!isAttack(card)) return incoming - fight.block >= 7 ? 20 : 1;
      return amount(card, 'damage');
    };
    const best = fight.hand.reduce((a, b, i) => (value(b) > value(fight.hand[a]) ? i : a), 0);
    fight =
      fight.hand.length > 0 && value(fight.hand[best]) >= 0
        ? playCard(chooseTarget(fight, 1), best, random)
        : endTurn(fight, random);
  }
  return fight;
}

/** The step that brings you nearer to an enemy, when you can't hit anyone from here. */
function closerTile(fight: Fight): Tile | undefined {
  if (bigHit(fight, fight.tile)) return undefined;
  const seen = fight.opponents.filter((opponent) => isSeen(fight, opponent));
  if (seen.some((opponent) => canHit(fight, fight.reach, opponent))) return undefined;
  const away = (tile: Tile) => Math.min(...seen.map((opponent) => distance(tile, opponent.tile)));
  const best = reachableTiles(fight)
    .filter((tile) => !bigHit(fight, tile))
    .sort((a, b) => away(a) - away(b))[0];
  return best && away(best) < away(fight.tile) ? best : undefined;
}

/** The step that gets you away from a big hit, when one is coming. It can take two. */
function safeTile(fight: Fight): Tile | undefined {
  if (!bigHit(fight, fight.tile)) return undefined;
  const away = (tile: Tile) =>
    (bigHit(fight, tile) ? 0 : 100) +
    Math.min(...fight.opponents.filter(({ health }) => health > 0).map((opponent) => distance(tile, opponent.tile)));
  const best = reachableTiles(fight).sort((a, b) => away(b) - away(a))[0];
  return best && away(best) > away(fight.tile) ? best : undefined;
}

const bigHit = (fight: Fight, tile: Tile) =>
  fight.opponents.some((opponent) => {
    const move = nextMove(fight, opponent);
    return opponent.health > 0 && (move.damage ?? 0) >= 20 && isInDanger(fight, opponent, move, tile);
  });
