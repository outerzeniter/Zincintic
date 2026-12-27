import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { tilesOf } from '../../src/game/fight/board.ts';
import { block, damage } from '../../src/game/fight/effects.ts';
import { openRoom } from '../../src/game/fight/encounter.ts';
import { describeMove, ENEMIES, type Enemy, type Move } from '../../src/game/fight/enemies.ts';
import { isEnraged, nextMove } from '../../src/game/fight/enemyMoves.ts';
import { type Fight, startFight } from '../../src/game/fight/fight.ts';
import { isWaiting } from '../../src/game/fight/order.ts';
import { endTurn } from '../../src/game/fight/turns.ts';
import { NEW_SAVE } from '../../src/game/save/save.ts';
import { card, enemy, handOf, perk, play, random, withFirst } from '../helpers/fight.ts';

const boss = (changes: Partial<Enemy> = {}) => enemy({ id: 'big', name: 'Big', health: 60, rank: 'boss', ...changes });

describe('bosses', () => {
  const before = (changes: Partial<Fight> = {}) =>
    handOf([card(damage(50)), card(damage(5))], { enemies: [enemy()], coming: boss(), ...changes });

  test('a boss steps in once everyone is beaten, and winning means beating it too', () => {
    const after = play(before({ health: 10 }));
    assert.equal(after.result, 'fighting');
    assert.deepEqual(after.opponents.map(({ enemy: { id }, health }) => [id, health]), [['test', 0], ['big', 60]]);
    assert.deepEqual([after.target, after.coming, after.arrivedOn], [1, null, 1]);
    assert.equal(after.health, 18, 'you catch your breath');
    const won = play({ ...after, opponents: after.opponents.map((o) => ({ ...o, health: Math.min(o.health, 5) })) });
    assert.equal(won.result, 'won');
  });

  test('it gets into a room that is full of props', () => {
    const { size } = before();
    const props = tilesOf(size).filter(({ row }) => row < size.rows - 1).map((tile) => ({ id: 'crate' as const, tile, hitsLeft: 2 }));
    const after = play(before({ props }));
    assert.deepEqual([after.result, after.opponents.length, after.props.length], ['fighting', 2, props.length - 1]);
  });

  test('you act before it does', () => {
    const after = play(before());
    assert.ok(isWaiting(after, 1));
    const next = endTurn(after, random);
    assert.equal(next.health, 32);
    assert.ok(endTurn(next, random).health < 32);
  });

  test('it also comes when the last enemy falls on its own turn, but not when you fall too', () => {
    const burning = withFirst(before(), { health: 1, statuses: { burn: 4 } });
    const after = endTurn(burning, random);
    assert.equal(after.opponents[1].health, 60);
    assert.equal(after.result, 'fighting');
    assert.equal(endTurn({ ...burning, health: 1 }, random).result, 'lost');
  });

  test('the last enemy still counts as beaten when a boss follows', () => {
    const fight = before();
    const perks = [{ perk: perk('beaten', [block(7)]), count: 0 }];
    assert.equal(play({ ...fight, perks }).block, 7);
  });

  test('below half health it does other things', () => {
    const angry = boss({ rage: [{ name: 'Rage', damage: 20 }] });
    const calm = handOf([], { enemies: [angry] });
    assert.equal(nextMove(calm, calm.opponents[0]).name, 'Hit');
    const enraged = withFirst(calm, { health: 30 });
    assert.ok(isEnraged(enraged.opponents[0]));
    assert.equal(nextMove(enraged, enraged.opponents[0]).name, 'Rage');
  });

  const against = (move: Move, changes: Partial<Fight> = {}) => handOf([], { enemies: [boss({ moves: [move] })], ...changes });

  test('it can hit several times and break your block', () => {
    assert.equal(endTurn(against({ name: 'Flurry', damage: 4, times: 3 }, { block: 5 }), random).health, 32 - 7);
    assert.equal(endTurn(against({ name: 'Crack', damage: 4, breaks: true }, { block: 50 }), random).health, 28);
    assert.equal(describeMove({ name: 'Flurry', damage: 4, times: 3 }), 'Flurry: 4 damage × 3');
  });

  test('it calls in helpers, but never more than two at once', () => {
    let fight = against({ name: 'Call', summons: 'test' }, { helpers: [enemy({ moves: [{ name: 'Wait' }] })] });
    for (let i = 0; i < 5; i++) fight = endTurn(fight, random);
    assert.equal(fight.opponents.length, 3);
    assert.equal(new Set(fight.opponents.map(({ tile }) => `${tile.column},${tile.row}`)).size, 3);
    assert.equal(fight.order.length, 4);
  });

  test('rooms set up their boss and whoever it calls in', () => {
    for (let seed = 0; seed < 40; seed++) {
      const save = {
        ...NEW_SAVE, room: 5, door: { state: 'open' as const, class: 'overload' as const, seed, minutes: 90, eased: 0 },
      };
      const fight = openRoom(save, '2026-12-26', random)!;
      assert.equal(fight.coming?.rank, 'boss');
      const calls = [...fight.coming!.moves, ...fight.coming!.rage!].flatMap(({ summons }) => summons ?? []);
      assert.deepEqual([...new Set(calls)].sort(), fight.helpers.map(({ id }) => id).sort());
    }
  });

  test('everyone a boss calls in exists', () => {
    for (const { moves, rage = [] } of Object.values(ENEMIES)) {
      for (const { summons } of [...moves, ...rage]) assert.ok(!summons || summons in ENEMIES, summons);
    }
    assert.equal(startFight({ deck: [], enemies: [enemy()], maxHealth: 9 }, random).coming, null);
  });
});
