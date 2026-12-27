import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { block, burn, chill, cleanse, damage, echo, keep, shock } from '../../src/game/fight/effects.ts';
import { ENEMIES, type Enemy } from '../../src/game/fight/enemies.ts';
import { nextMove } from '../../src/game/fight/enemyMoves.ts';
import { ENEMY_TYPES } from '../../src/game/fight/enemyTypes.ts';
import type { Statuses } from '../../src/game/fight/statuses.ts';
import { HARMFUL, mixStatuses, REACTIONS } from '../../src/game/fight/synthesis.ts';
import { endTurn } from '../../src/game/fight/turns.ts';
import { card, enemy, handOf, healths, play, random, withFirst } from '../helpers/fight.ts';

describe('lasting effects', () => {
  const alone = (statuses: Statuses, changes: Partial<Enemy> = {}) =>
    withFirst(handOf([], { enemies: [enemy(changes)] }), { statuses });

  test('weaken lowers one move only', () => {
    const weak = alone({ weaken: 5 });
    assert.equal(nextMove(weak, weak.opponents[0]).damage, 3);
    assert.equal(nextMove(weak, endTurn(weak, random).opponents[0]).damage, 8);
  });

  test('burn drops by half and poison by one, and both can win the fight', () => {
    const after = (statuses: Statuses) => endTurn(alone(statuses), random).opponents[0];
    assert.equal(after({ burn: 7 }).health, 33);
    assert.equal(after({ burn: 7 }).statuses.burn, 3);
    assert.equal(after({ poison: 7 }).health, 33);
    assert.equal(after({ poison: 7 }).statuses.poison, 6);
    assert.equal(endTurn(alone({ burn: 40 }), random).result, 'won');
  });

  test('ten chill makes an enemy skip one move', () => {
    const fight = alone({ chill: 12 });
    assert.equal(nextMove(fight, fight.opponents[0]).name, 'Frozen');
    const after = endTurn(fight, random);
    assert.equal(after.health, 32);
    assert.equal(after.opponents[0].statuses.chill, 2);
    assert.equal(nextMove(after, after.opponents[0]).damage, 8);
  });

  test('a frozen player has less charge for one turn', () => {
    const frozen = endTurn(handOf([], { statuses: { chill: 10 }, enemies: [enemy({ moves: [{ name: 'Rest' }] })] }), random);
    assert.equal(frozen.statuses.chill, undefined, 'it wears off after the turn it was felt in');
    const hit = endTurn(handOf([], { statuses: { chill: 8 }, enemies: [enemy({ type: 'cryo' })] }), random);
    assert.equal(hit.charge, 1);
    assert.equal(endTurn(hit, random).charge, 3);
  });

  test('power and shock add to each hit, on both sides', () => {
    const strong = handOf([card(shock(2), damage(4, { times: 2 }))], { statuses: { power: 1 }, enemies: [enemy({ type: 'cryo' })] });
    assert.equal(healths(play(strong))[0], 40 - 2 * (4 + 1 + 2));
    const shocked = handOf([], { statuses: { shock: 6 }, enemies: [enemy({ type: 'machine' })] });
    assert.equal(endTurn(shocked, random).health, 32 - (8 + 3));
  });

  test('thorns hurt whoever attacks', () => {
    const both = withFirst(handOf([card(damage(5))], { statuses: { thorns: 3 }, enemies: [enemy()] }), { statuses: { thorns: 2 } });
    assert.equal(play(both).health, 30);
    assert.equal(endTurn(both, random).opponents[0].health, 37);
  });

  test('kept block stays, up to its limit, and the rest goes', () => {
    const fight = handOf([card(block(20), keep(5))], { enemies: [enemy()] });
    assert.equal(endTurn(play(fight), random).block, 5);
    assert.equal(endTurn(play(handOf([card(block(20))])), random).block, 0);
  });

  test('echo plays the next card twice for one price', () => {
    const ready = play(handOf([card(echo(1)), card(damage(5)), card(damage(5))]));
    const twice = play(ready);
    assert.equal(healths(twice)[0], 30);
    assert.equal(twice.charge, 1);
    assert.equal(healths(play(twice))[0], 25);
  });

  test('cleanse takes off what hurts and leaves what helps', () => {
    const { statuses } = play(handOf([card(cleanse(3))], { statuses: { poison: 2, power: 2 } }));
    assert.equal(statuses.poison, 0);
    assert.equal(statuses.power, 2);
  });
});

describe('types, gear and synthesis', () => {
  test('every enemy can attack and defend', () => {
    for (const { id, moves, role } of Object.values(ENEMIES)) {
      assert.ok(new Set(moves.map(({ name }) => name)).size >= 3, id);
      assert.ok(moves.some(({ damage: hit, inflicts }) => hit || inflicts), `${id} never attacks`);
      assert.ok(moves.some(({ block: guard, heal: mend, helps }) => guard || mend || helps), `${id} never defends`);
      assert.equal(moves.some(({ helps }) => helps), role === 'support', `${id} helps its team`);
    }
  });

  test('a type ignores one status and takes double of another', () => {
    for (const { id, immune, weakTo } of ENEMY_TYPES) {
      const target = handOf([{ ...card(), effects: [{ type: immune, amount: 3 }, { type: weakTo, amount: 3 }] }], { enemies: [enemy({ type: id })] });
      const { statuses } = play(target).opponents[0];
      assert.equal(statuses[immune], undefined, id);
      assert.equal(statuses[weakTo], 6, id);
    }
  });

  test('type and gear only add to hits that get past block', () => {
    const fight = (guard: number) =>
      endTurn(handOf([], { block: guard, enemies: [enemy({ type: 'thermal', gear: 'flame-nozzle' })] }), random);
    assert.equal(fight(0).statuses.burn, 4);
    assert.equal(fight(8).statuses.burn, undefined);
  });

  test("an enemy's own type and gear can react on the player", () => {
    const after = endTurn(handOf([], { enemies: [enemy({ type: 'thermal', gear: 'cryo-tank' })] }), random);
    assert.equal(after.health, 32 - 8 - 4);
    assert.deepEqual(after.reactions, ['Thermal shock']);
    assert.deepEqual([after.statuses.burn, after.statuses.chill], [undefined, undefined]);
  });

  test('two statuses from your cards react on an enemy', () => {
    const fight = play(handOf([card(burn(4), chill(5))], { enemies: [enemy({ type: 'machine', moves: [{ name: 'Rest' }] })] }));
    assert.equal(healths(fight)[0], 40 - 9);
    assert.deepEqual(fight.opponents[0].reactions, ['Thermal shock']);
  });

  test('every pair of elements has one reaction, and mixing always settles', () => {
    for (const a of HARMFUL) {
      for (const b of HARMFUL) {
        if (a >= b) continue;
        assert.equal(REACTIONS.filter(({ of }) => of.includes(a) && of.includes(b)).length, 1, `${a} and ${b}`);
      }
    }
    const { statuses } = mixStatuses({ burn: 3, poison: 3 }, { shock: 3, chill: 3 });
    assert.ok(HARMFUL.filter((id) => statuses[id]).length <= 1);
  });

  test('rust eats into the block that is gained, and wears off', () => {
    const rusty = handOf([card(block(8))], { statuses: { rust: 3 } });
    assert.equal(play(rusty).block, 5);
    assert.equal(play(handOf([card(block(2))], { statuses: { rust: 3 } })).block, 0);
    assert.equal(endTurn(rusty, random).statuses.rust, 2);
  });

  test('rust reacts with every other element and with thorns', () => {
    for (const id of ['burn', 'chill', 'shock', 'poison', 'thorns'] as const) {
      const { reactions } = mixStatuses({ rust: 3 }, { [id]: 3 });
      assert.equal(reactions.length, 1, id);
    }
  });

  test('enemies can strengthen themselves and hurt you through block', () => {
    const moves = [{ name: 'Rev', gains: { power: 2 }, inflicts: { burn: 4 } }, { name: 'Hit', damage: 5 }];
    const after = endTurn(handOf([], { block: 50, enemies: [enemy({ moves })] }), random);
    assert.equal(after.statuses.burn, 4);
    assert.equal(nextMove(after, after.opponents[0]).damage, 7);
  });
});
