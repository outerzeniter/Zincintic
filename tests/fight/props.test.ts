import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import type { Tile } from '../../src/game/fight/board.ts';
import { block, burn, chill, damage } from '../../src/game/fight/effects.ts';
import type { Move } from '../../src/game/fight/enemies.ts';
import { nextMove } from '../../src/game/fight/enemyMoves.ts';
import { shoot, step } from '../../src/game/fight/fight.ts';
import type { PlacedProp, PropId } from '../../src/game/fight/props.ts';
import { endTurn, playTurn } from '../../src/game/fight/turns.ts';
import { labelsAt } from '../../src/game/fight/zones.ts';
import { card, enemy, handOf, healths, play, random, withFirst } from '../helpers/fight.ts';

const at = (column: number, row: number): Tile => ({ column, row });
const place = (id: PropId, column: number, row: number): PlacedProp => ({ id, tile: at(column, row), hitsLeft: 1 });

/** One enemy at the back and you in the front corner, with nothing else in the room. */
const duel = (props: PlacedProp[], cards = [card(damage(5))], moves: Move[] = [{ name: 'Wait' }]) =>
  withFirst(handOf(cards, { enemies: [enemy({ type: 'machine', moves })], props, tile: at(0, 3), aimedAt: at(0, 3) }), { tile: at(0, 0), block: 0 });

describe('special props', () => {
  test('an amplifier helps whoever stands next to it', () => {
    assert.deepEqual(healths(play(duel([place('amplifier', 1, 2)]))), [32]);
    assert.deepEqual(healths(play(duel([]))), [35]);
    const hit = [{ name: 'Hit', damage: 8 }];
    assert.equal(endTurn(duel([place('amplifier', 1, 1)], [], hit), random).health, 32 - 11);
  });

  test('a coolant vat doubles chill, halves burn and makes the chilled brittle', () => {
    const near = [place('coolant-vat', 1, 0)];
    assert.equal(play(duel(near, [card(chill(3))])).opponents[0].statuses.chill, 6);
    assert.equal(play(duel(near, [card(burn(4))])).opponents[0].statuses.burn, 2);
    assert.equal(play(duel([], [card(chill(3))])).opponents[0].statuses.chill, 3);
    assert.deepEqual(healths(play(withFirst(duel(near), { statuses: { chill: 1 } }))), [31]);
  });

  test('a hedge gives thorns', () => {
    assert.equal(play(duel([place('thorn-hedge', 1, 0)])).health, 29);
  });

  test('a tesla coil and a bio-reactor act after the enemies', () => {
    const zapped = playTurn(duel([place('tesla-coil', 1, 0)]), random);
    assert.equal(zapped.steps.filter((step) => 'prop' in step).length, 1);
    assert.deepEqual(healths(zapped.fight), [36]);
    assert.equal(zapped.fight.health, 32);
    const healed = endTurn({ ...duel([place('bio-reactor', 1, 2)]), health: 20 }, random);
    assert.equal(healed.health, 24);
  });

  test('an ice pylon shatters along its row and column', () => {
    const shatter = (column: number, row: number) => {
      const pylon = place('ice-pylon', column, row);
      return shoot(duel([pylon]), pylon, random);
    };
    const after = shatter(0, 1);
    assert.deepEqual(healths(after), [31]);
    assert.equal(after.health, 23);
    assert.equal(after.statuses.chill, 4);
    const aside = shatter(1, 1);
    assert.deepEqual([aside.health, ...healths(aside)], [32, 40]);
  });

  test('a gravity well drags everyone closer and crushes whoever is next to it', () => {
    const well = duel([place('gravity-well', 2, 1)]);
    const after = endTurn(well, random);
    assert.notDeepEqual(after.tile, well.tile);
    assert.ok(healths(after)[0] <= 35);
  });

  test('a phase gate takes you to the other one', () => {
    const fight = duel([place('phase-gate', 0, 2), place('phase-gate', 2, 1)]);
    const after = step(fight, at(0, 2), random);
    assert.deepEqual(after.tile, at(2, 1));
    assert.equal(after.props.length, 2);
  });

  test('they say what they do to a tile', () => {
    assert.deepEqual(labelsAt(duel([place('amplifier', 1, 2)]), at(0, 3)), ['+3 damage']);
    assert.deepEqual(labelsAt(duel([place('amplifier', 1, 1)]), at(0, 3)), []);
  });
});

describe('enemy tricks', () => {
  test('a hook pulls you closer, a push moves you away', () => {
    assert.equal(endTurn(duel([], [], [{ name: 'Hook', pulls: 1 }]), random).tile.row, 2);
    const front = { ...duel([], [], [{ name: 'Push', pulls: -1 }]), tile: at(0, 2), aimedAt: at(0, 2) };
    assert.notDeepEqual(endTurn(front, random).tile, at(0, 2));
  });

  test('drained charge is missing for one turn', () => {
    const moves = [{ name: 'Drain', drains: 1 }, { name: 'Wait' }];
    const drained = endTurn(duel([], [], moves), random);
    assert.equal(drained.charge, 2);
    assert.equal(endTurn(drained, random).charge, 3);
  });

  test('a leap ends next to you, and a dropped prop lands close to you', () => {
    const [leapt] = playTurn(duel([], [], [{ name: 'Leap', leaps: true }]), random).steps;
    assert.equal(leapt.fight.opponents[0].tile.row, 2);
    const dropped = endTurn(duel([], [], [{ name: 'Mine', drops: 'fuel-cell' }]), random);
    assert.deepEqual(dropped.props.map(({ id, tile }) => [id, tile]), [['fuel-cell', at(1, 2)]]);
  });

  test('one attack can only have so many props in the room', () => {
    let fight = { ...duel([], [], [{ name: 'Mine', drops: 'fuel-cell', block: 1 }]), mostDrops: 2, tile: at(2, 2) };
    for (let i = 0; i < 6; i++) fight = endTurn(fight, random);
    assert.equal(fight.props.length, 2);
    assert.equal(nextMove(fight, fight.opponents[0]).drops, undefined);
    const shot = shoot(fight, fight.props[0], random);
    assert.equal(nextMove(shot, shot.opponents[0]).drops, 'fuel-cell');
  });

  test('block never goes below zero with rust', () => {
    assert.equal(play(handOf([card(block(1))], { statuses: { rust: 9 } })).block, 0);
  });
});
