import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  block, burn, charge, damage, describePerk, draw, type Effect, enhance, heal, poison, power, thorns, weaken,
} from '../../src/game/fight/effects.ts';
import { canPlay, chooseTarget } from '../../src/game/fight/fight.ts';
import { endTurn } from '../../src/game/fight/turns.ts';
import { card, enemy, handOf, healths, perk, play, random, withFirst } from '../helpers/fight.ts';

describe('cards', () => {
  test('damage goes through block first, unless it pierces', () => {
    const blocking = (effect: Effect) => withFirst(handOf([card(effect)]), { block: 4 });
    assert.equal(healths(play(blocking(damage(6))))[0], 38);
    const pierced = play(blocking(damage(6, { pierce: true })));
    assert.equal(healths(pierced)[0], 34);
    assert.equal(pierced.opponents[0].block, 4);
  });

  test('repeated hits, sweeps and chosen targets land where they should', () => {
    const triple = chooseTarget(handOf([card(damage(3, { times: 3 }))]), 1);
    assert.deepEqual(healths(play(triple)), [40, 31]);
    assert.deepEqual(healths(play(handOf([card(damage(16, { all: true }))]))), [24, 24]);
  });

  test('beating the target moves on to the next enemy, and beaten ones cannot be chosen', () => {
    const fight = play(withFirst(handOf([card(damage(5))]), { health: 3 }));
    assert.equal(fight.target, 1);
    assert.equal(chooseTarget(fight, 0), fight);
  });

  test('a card that costs too much cannot be played', () => {
    const fight = handOf([card(damage(5))], { charge: 0 });
    assert.equal(canPlay(fight, fight.hand[0]), false);
    assert.equal(play(fight), fight);
  });

  test('healing stops at full health and charge cards pay back', () => {
    const fight = play(handOf([card(heal(9), charge(2))], { health: 28 }));
    assert.equal(fight.health, 32);
    assert.equal(fight.charge, 4);
  });

  test('drawing reshuffles the discard pile without the card being played', () => {
    const scan = card(draw(2));
    const other = { ...card(), id: 'other' };
    const fight = play(handOf([scan], { discard: [other] }));
    assert.deepEqual(fight.hand, [other]);
    assert.deepEqual(fight.discard, [scan]);
  });
});

describe("items' own effects", () => {
  test('they go off at their moment, and only as often as they say', () => {
    const fight = handOf([card(damage(1)), card(block(1)), card(damage(1))], {
      withPerks: [perk('attack', [damage(10)], 2), perk('support', [heal(1)]), perk('fightStart', [power(2)])],
      statuses: {},
      health: 20,
    });
    const once = play(fight);
    assert.equal(healths(once)[0], 39);
    const helped = play(once);
    assert.equal(helped.health, 21);
    assert.equal(healths(play(helped))[0], 39 - 11);
  });

  test('fight start, beaten, hurt and turn end moments', () => {
    assert.equal(handOf([], { withPerks: [perk('fightStart', [power(2)])] }).statuses.power, 2);
    const beaten = handOf([card(damage(99, { all: true }))], { health: 10, withPerks: [perk('beaten', [heal(3)])], enemies: [enemy(), enemy(), enemy({ health: 200 })] });
    assert.equal(play(beaten).health, 16);
    const hurt = (guard: number) => endTurn(handOf([], { block: guard, withPerks: [perk('hurt', [block(4)])] }), random).block;
    assert.equal(hurt(0), 4);
    assert.equal(hurt(16), 0);
    assert.equal(endTurn(handOf([], { withPerks: [perk('turnEnd', [block(16)])] }), random).health, 32);
  });

  test('they describe themselves', () => {
    assert.equal(describePerk(perk('attack', [damage(3, { all: true }), burn(2)], 3)), 'Every 3rd attack card: 3 damage to all, burn 2.');
    assert.equal(describePerk(perk('fightStart', [thorns(2)])), 'When a fight starts: +2 thorns.');
  });

  test('enhancing raises what can grow', () => {
    assert.equal(enhance(damage(6), 1).amount, 7);
    assert.equal(enhance(poison(5), 3).amount, 8);
    assert.equal(enhance(weaken(4), 0).amount, 4);
    assert.equal(enhance(draw(2), 3).amount, 2);
  });
});
