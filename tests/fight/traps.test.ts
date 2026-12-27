import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { TRAP_ART } from '../../src/art/traps.ts';
import type { Tile } from '../../src/game/fight/board.ts';
import { block, damage, echo, weaken } from '../../src/game/fight/effects.ts';
import type { Enemy } from '../../src/game/fight/enemies.ts';
import { canPlay, type Fight, playCard } from '../../src/game/fight/fight.ts';
import { trapTiles } from '../../src/game/fight/traps.ts';
import { endTurn, playTurn } from '../../src/game/fight/turns.ts';
import { type Card, describeCard, equipment, ITEMS, NOT_UPGRADED } from '../../src/game/items/items.ts';
import { card, enemy, handOf, healths, type Options, random, withFirst } from '../helpers/fight.ts';

const at = (column: number, row: number): Tile => ({ column, row });
const trapCard = (...effects: Card['effects']): Card => ({ ...card(...effects), item: 'snare-mine', trap: true });

/** You in the front corner, and one enemy at the back. */
const room = (cards: Card[], changes: Partial<Enemy> = {}, options: Options = {}) =>
  withFirst(
    handOf(cards, { enemies: [enemy({ type: 'machine', moves: [{ name: 'Wait' }], ...changes })], tile: at(0, 3), aimedAt: at(0, 3), ...options }),
    { tile: at(0, 0), block: 0 },
  );
const put = (fight: Fight, tile: Tile) => playCard(fight, 0, random, tile);

describe('traps', () => {
  test('a trap does nothing until an enemy is near, then hits it before it acts', () => {
    const far = put(room([trapCard(damage(10), weaken(3))], { moves: [{ name: 'Shot', damage: 8, from: 'far' }] }), at(3, 3));
    assert.deepEqual([healths(far), far.traps.length, far.charge], [[40], 1, 2]);
    const waited = endTurn(far, random);
    assert.deepEqual([healths(waited), waited.traps.length], [[40], 1]);

    const near = put(room([trapCard(damage(10), weaken(3))], { moves: [{ name: 'Shot', damage: 8, from: 'far' }] }), at(1, 1));
    const { steps, fight } = playTurn(near, random);
    assert.ok('trap' in steps[0]);
    assert.deepEqual([healths(fight), fight.traps.length], [[30], 0]);
    assert.ok(fight.health > endTurn(far, random).health, 'it was weakened before it hit');
  });

  test('an enemy that walks up to a trap sets it off', () => {
    const waiting = put(room([trapCard(damage(10))], { role: 'melee', moves: [{ name: 'Bite', damage: 5 }] }), at(1, 3));
    const { steps, fight } = playTurn(waiting, random);
    assert.ok('trap' in steps.at(-1)!);
    assert.deepEqual([healths(fight), fight.health], [[30], 32]);
  });

  test('it hits everyone in reach but you, and beating the last enemy wins', () => {
    const two = handOf([trapCard(damage(50, { all: true }))], { enemies: [enemy({ moves: [{ name: 'Wait' }] }), enemy({ moves: [{ name: 'Wait' }] })] });
    const crowd = { ...two, opponents: two.opponents.map((o, index) => ({ ...o, tile: at(1 + index, 0) })) };
    const after = endTurn(put(crowd, at(2, 2)), random);
    assert.deepEqual([after.result, healths(after), after.health], ['won', [0, 0], 32]);
  });

  test('what a trap card does for you happens right away, and echo doubles the trap', () => {
    const after = put(room([trapCard(block(5), damage(4))]), at(1, 2));
    assert.deepEqual([after.block, after.traps[0].effects.length], [5, 1]);
    const doubled = put(room([trapCard(damage(4))], {}, { statuses: { echo: 1 } }), at(1, 2));
    assert.deepEqual([doubled.traps.length, doubled.traps[0].effects.length, doubled.statuses.echo], [1, 2, 0]);
    assert.equal(trapCard(echo(1)).effects.length, 1);
  });

  test('traps only go on free tiles close to you, and the oldest one makes room', () => {
    const fight = room([trapCard(damage(1)), trapCard(damage(2)), trapCard(damage(3))], {}, {
      props: [{ id: 'crate', tile: at(1, 2), hitsLeft: 2 }],
    });
    const free = trapTiles(fight);
    for (const tile of [at(0, 3), at(0, 0), at(1, 2), at(4, 3)]) assert.ok(!free.some((t) => t.column === tile.column && t.row === tile.row));
    assert.equal(put(fight, at(1, 2)), fight);
    assert.equal(playCard(fight, 0, random), fight, 'it needs a tile');
    const full = put(put(put(fight, at(1, 3)), at(2, 3)), at(3, 3));
    assert.deepEqual(full.traps.map(({ effects }) => effects[0].amount), [2, 3]);
    assert.equal(canPlay({ ...fight, tile: at(0, 3) }, fight.hand[0]), true);
  });

  test('every trap you can find leaves a trap with a picture, and its cards say so', () => {
    const traps = Object.values(ITEMS).filter(({ itemClass }) => itemClass === 'Traps');
    assert.deepEqual(traps.map(({ id }) => id).sort(), Object.keys(TRAP_ART).sort());
    for (const { id } of traps) {
      const { deck } = equipment({ [id]: { ...NOT_UPGRADED, added: 1 } }, { tool: id });
      assert.equal(deck.length, 2);
      for (const each of deck) assert.ok(each.trap && /Trap, [12] tiles? around: /.test(describeCard(each)), describeCard(each));
    }
  });
});
