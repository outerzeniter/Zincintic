import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { cornerFor, isOnScreen, viewOf } from '../../src/features/fight/perspective.ts';
import { whyNotHit } from '../../src/game/fight/aim.ts';
import { type Area, distance, type Tile } from '../../src/game/fight/board.ts';
import { block, damage, type Reach } from '../../src/game/fight/effects.ts';
import { openRoom } from '../../src/game/fight/encounter.ts';
import { describeMove, type Enemy, type Move } from '../../src/game/fight/enemies.ts';
import { nextMove } from '../../src/game/fight/enemyMoves.ts';
import {
  canPlay, chooseTarget, type Fight, possibleSteps, reachableTiles, shoot, startFight, step,
} from '../../src/game/fight/fight.ts';
import type { PlacedProp } from '../../src/game/fight/props.ts';
import type { RoleId } from '../../src/game/fight/roles.ts';
import { endTurn } from '../../src/game/fight/turns.ts';
import type { Card } from '../../src/game/items/items.ts';
import { NEW_SAVE } from '../../src/game/save/save.ts';
import { circuitById, CIRCUITS } from '../../src/game/world/circuits.ts';
import { CLASSES } from '../../src/game/world/classes.ts';
import { card, enemy, handOf, healths, type Options, play, random, withFirst } from '../helpers/fight.ts';
import { seeded } from '../helpers/seeded.ts';

describe('the battlefield', () => {
  const at = (column: number, row: number): Tile => ({ column, row });
  const crate = (column: number, row: number): PlacedProp => ({ id: 'crate', tile: at(column, row), hitsLeft: 2 });
  const cell = (column: number, row: number): PlacedProp => ({ id: 'fuel-cell', tile: at(column, row), hitsLeft: 1 });
  const hitting = (area: Area) => [enemy({ moves: [{ name: 'Hit', damage: 8, area }] })];

  test('the first step of a turn is free, the next ones cost charge', () => {
    const fight = handOf([]);
    const once = step(fight, at(1, 3), random);
    assert.deepEqual([once.tile, once.charge], [at(1, 3), 3]);
    const twice = step(once, at(1, 2), random);
    assert.deepEqual([twice.tile, twice.charge], [at(1, 2), 2]);
    assert.equal(step(fight, at(0, 0), random), fight, 'too far');
    assert.equal(step({ ...once, charge: 0 }, at(1, 2), random).tile.row, 3, 'no charge left');
    assert.equal(endTurn(twice, random).steps, 0);
  });

  test('solid props and enemies are in the way', () => {
    const fight = handOf([], { props: [crate(2, 2)] });
    assert.deepEqual(reachableTiles(fight), [at(3, 3), at(1, 3)]);
    const near = withFirst(fight, { tile: at(1, 3) });
    assert.deepEqual(reachableTiles(near), [at(3, 3)]);
    assert.deepEqual(reachableTiles(withFirst(near, { health: 0 })), [at(3, 3), at(1, 3)]);
  });

  test('a step on slick floors slides until something is in the way', () => {
    const fight = handOf([], { slick: true, props: [crate(2, 0), { id: 'repair-kit', tile: at(3, 3), hitsLeft: 1 }], health: 10 });
    assert.deepEqual(reachableTiles(fight), [at(2, 1), at(4, 3), at(0, 3)]);
    const slid = step(fight, at(4, 3), random);
    assert.deepEqual([slid.tile, slid.health, slid.props.length], [at(4, 3), 15, 1]);
  });

  test('stepping out of the red tiles makes a move miss', () => {
    const ends = (area: Area, ...tiles: Tile[]) => {
      const fight = handOf([], { enemies: hitting(area) });
      return endTurn(tiles.reduce((moved, tile) => step(moved, tile, random), fight), random).health;
    };
    assert.equal(ends('line'), 24);
    assert.equal(ends('line', at(1, 3)), 32);
    assert.equal(ends('row', at(1, 3)), 24);
    assert.equal(ends('row', at(2, 2)), 32);
    assert.equal(ends('cross', at(1, 3)), 24);
    assert.equal(ends('cross', at(1, 3), at(1, 2)), 32);
    assert.equal(ends('square', at(1, 3), at(1, 2)), 24);
    assert.equal(ends('square', at(1, 3), at(0, 3)), 32);
    assert.equal(ends('room', at(1, 3), at(0, 3)), 24);
  });

  test('a move that misses leaves no statuses and gets no thorns', () => {
    const moves = [{ name: 'Fire', damage: 5, block: 3, inflicts: { burn: 4 }, area: 'line' as const }];
    const fight = handOf([], { enemies: [enemy({ moves })], statuses: { thorns: 5 } });
    const missed = endTurn(step(fight, at(1, 3), random), random);
    assert.deepEqual([missed.statuses.burn, missed.opponents[0].health, missed.opponents[0].block], [undefined, 40, 3]);
    assert.equal(describeMove(nextMove(step(fight, at(1, 3), random), fight.opponents[0])), 'Fire: misses you, 3 block');
  });

  test('cover halves hits, then breaks', () => {
    const fight = handOf([], { enemies: hitting('room'), props: [crate(2, 2)] });
    assert.equal(nextMove(fight, fight.opponents[0]).damage, 4);
    const once = endTurn(fight, random);
    assert.deepEqual([once.health, once.props[0].hitsLeft], [28, 1]);
    const twice = endTurn(once, random);
    assert.deepEqual([twice.health, twice.props.length], [24, 0]);
    assert.equal(endTurn(twice, random).health, 16);
  });

  test('shooting a prop hurts everyone next to it', () => {
    const base = handOf([], { props: [cell(1, 1), crate(0, 0)] });
    const fight = { ...base, opponents: base.opponents.map((o, i) => ({ ...o, tile: at(i * 4, 0) })) };
    const shot = shoot(fight, fight.props[0], random);
    assert.deepEqual([healths(shot), shot.health, shot.charge, shot.props.length], [[30, 40], 32, 2, 1]);
    assert.equal(shot.opponents[0].statuses.burn, 2);
    assert.equal(shoot({ ...fight, tile: at(2, 2) }, fight.props[0], random).health, 22);
    assert.equal(shoot(fight, fight.props[1], random), fight, 'a crate does not blow up');
    assert.equal(shoot({ ...fight, charge: 0 }, fight.props[0], random).charge, 0);
  });

  test('enemies can set off a prop with their own attack', () => {
    const base = handOf([], { enemies: hitting('line'), props: [cell(2, 1)] });
    const after = endTurn(withFirst(base, { tile: at(1, 0) }), random);
    assert.deepEqual([after.health, after.opponents[0].health, after.props.length], [24, 30, 0]);
  });

  const reaching = (reach: Reach): Card => ({ ...card(damage(6)), reach });

  test('melee hits near you, spears get 2 tiles far, and ranged goes as far as you see', () => {
    const hits = (reach: Reach, row: number) => {
      const fight = withFirst(handOf([reaching(reach)], { enemies: [enemy()] }), { tile: at(2, row) });
      return canPlay(fight, fight.hand[0]) && healths(play(fight))[0] < 40;
    };
    assert.deepEqual([hits('close', 2), hits('close', 1)], [true, false]);
    assert.deepEqual([hits('long', 1), hits('long', 0)], [true, false]);
    assert.ok(hits('far', 0));
  });

  test('a solid prop on the line stops a shot, but not one beside it', () => {
    const shot = (props: PlacedProp[], tile: Tile) => {
      const fight = withFirst(handOf([reaching('far')], { enemies: [enemy()], props }), { tile });
      return whyNotHit(fight, 'far', fight.opponents[0]);
    };
    assert.equal(shot([crate(2, 1)], at(2, 0)), 'blocked');
    assert.equal(shot([crate(1, 1)], at(2, 0)), undefined);
    assert.equal(shot([crate(1, 2)], at(0, 1)), 'blocked', 'diagonally too');
    assert.equal(whyNotHit(handOf([], { props: [crate(2, 1)] }), 'close', handOf([]).opponents[0]) === 'blocked', false);
  });

  test('an attack goes for the nearest enemy when your target is out of reach', () => {
    const base = withFirst(handOf([reaching('close')]), { tile: at(2, 0) });
    const fight = { ...base, target: 0, opponents: base.opponents.map((o, i) => (i === 1 ? { ...o, tile: at(3, 2) } : o)) };
    assert.deepEqual(healths(play(fight)), [40, 34]);
  });

  test('a melee weapon gives a second free step', () => {
    const fight = step(handOf([], { reach: 'close' }), at(1, 3), random);
    assert.equal(step(fight, at(1, 2), random).charge, 3);
  });

  test('on slick floors a melee weapon stops you next to the enemy you slide past', () => {
    const slide = (reach: Reach) => {
      const fight = withFirst(handOf([], { enemies: [enemy()], slick: true, reach }), { tile: at(1, 1) });
      const up = possibleSteps(fight).find((path) => path[0].column === 2 && path[0].row === 2)!;
      return up[up.length - 1];
    };
    assert.deepEqual(slide('close'), at(2, 2));
    assert.deepEqual(slide('far'), at(2, 0));
  });

  test('melee enemies run up to attack and step back to defend, and the front row stays yours', () => {
    const moved = (role: RoleId, row: number, move: Move) => {
      const fight = withFirst(handOf([], { enemies: [enemy({ role, moves: [move] })] }), { tile: at(2, row) });
      return endTurn(fight, random).opponents[0].tile;
    };
    const hit = { name: 'Hit', damage: 1 };
    assert.deepEqual(moved('melee', 0, hit), at(2, 2));
    assert.deepEqual(moved('melee', 2, hit), at(2, 2));
    assert.notDeepEqual(moved('melee', 1, { name: 'Guard', block: 1 }), at(2, 1));
    assert.deepEqual(moved('ranged', 0, hit), at(2, 0));
    assert.ok(distance(moved('ranged', 2, hit), at(2, 3)) > 1, 'a ranged enemy backs away');
  });

  test('rings spare the tile they are aimed at, and one step gets you off a checkered floor', () => {
    const stay = endTurn(handOf([], { enemies: hitting('ring') }), random);
    assert.equal(stay.health, 32);
    const start = handOf([], { enemies: hitting('checkers') });
    assert.equal(endTurn(start, random).health, 24);
    assert.equal(endTurn(step(start, at(1, 3), random), random).health, 32);
  });

  test('wherever a slide ends, its first tile is on the screen to tap', () => {
    for (let seed = 0; seed < 150; seed++) {
      const room = seed % circuitById('coolant').rooms.length;
      const door = { state: 'open' as const, class: 'overload' as const, seed, minutes: 90, eased: 0 };
      const fight = openRoom({ ...NEW_SAVE, circuit: 'coolant', room, door }, '2026-12-26', seeded(seed))!;
      const floor = { width: 372, top: 62, height: 200, corner: cornerFor(fight.size, fight.tile), view: viewOf(fight.size) };
      const paths = possibleSteps(fight);
      assert.ok(paths.length > 0);
      for (const path of paths) {
        assert.ok(isOnScreen(floor, path[0]));
        assert.notDeepEqual(step(fight, path[path.length - 1], random).tile, fight.tile);
      }
    }
  });

  test('a room never starts with more props than its difficulty allows, and gates come in pairs', () => {
    for (const { id, rooms } of CIRCUITS) {
      for (const { id: classId, props } of CLASSES) {
        for (let seed = 0; seed < 20; seed++) {
          const door = { state: 'open' as const, class: classId, seed, minutes: 90, eased: 0 };
          const fight = openRoom({ ...NEW_SAVE, circuit: id, room: seed % rooms.length, door }, '2026-12-26', seeded(seed))!;
          assert.ok(fight.props.length <= props && fight.props.length >= props - 1, `${id} ${classId} ${fight.props.length}`);
          assert.equal(fight.props.filter((prop) => prop.id === 'phase-gate').length % 2, 0);
        }
      }
    }
  });

  test('every room fits its props, and you can always step out of your corner', () => {
    for (const { id, props } of CIRCUITS) {
      for (let seed = 1; seed <= 100; seed++) {
        const ids = [...props.always, ...props.sometimes];
        const fight = startFight({ deck: [], enemies: [enemy(), enemy(), enemy()], maxHealth: 1, props: ids }, seeded(seed));
        assert.equal(fight.props.length, ids.length, id);
        const taken = [fight.tile, ...fight.opponents.map(({ tile }) => tile), ...fight.props.map(({ tile }) => tile)];
        assert.equal(new Set(taken.map(({ column, row }) => `${column} ${row}`)).size, taken.length);
        assert.ok(reachableTiles(fight).length >= 2);
      }
    }
  });
});

describe('roles', () => {
  const at = (column: number, row: number): Tile => ({ column, row });
  const facing = (row: number, changes: Partial<Enemy>) =>
    withFirst(handOf([], { enemies: [enemy(changes), enemy({ moves: [{ name: 'Wait' }] })] }), { tile: at(2, row) });
  const next = (fight: Fight) => nextMove(fight, fight.opponents[0]);

  test('melee enemies only hit the tiles around them, and further with the right weapon', () => {
    const melee = { role: 'melee', moves: [{ name: 'Hit', damage: 8 }, { name: 'Slam', damage: 8, reach: 2 }] } as const;
    const changes = { ...melee, moves: [...melee.moves] };
    assert.deepEqual([next(facing(2, changes)).misses, next(facing(1, changes)).misses], [undefined, "can't reach you"]);
    assert.equal(next(facing(1, { ...changes, gear: 'extender-arm' })).misses, undefined);
    assert.equal(next(withFirst(facing(1, changes), { moved: 1 })).misses, undefined);
  });

  test('a melee attack that cannot reach you is kept for later and goes through cover', () => {
    const far = endTurn(facing(0, { role: 'melee' }), random);
    assert.deepEqual([far.health, far.opponents[0].moved], [32, 0]);
    const crate: PlacedProp = { id: 'crate', tile: at(2, 2), hitsLeft: 2 };
    const near = { ...withFirst(facing(2, { role: 'melee' }), { tile: at(1, 2) }), props: [crate] };
    assert.equal(next(near).damage, 8);
  });

  test('ranged enemies cannot shoot you up close, unless they carry a blade', () => {
    assert.equal(next(facing(1, { role: 'ranged' })).misses, undefined);
    assert.equal(next(facing(2, { role: 'ranged' })).misses, 'too close to shoot');
    assert.equal(next(facing(2, { role: 'ranged', gear: 'gun-blade' })).damage, 8);
  });

  test('supports help their team, and attack once they are alone', () => {
    const support = enemy({
      gear: 'signal-booster',
      moves: [{ name: 'Mend', helps: { heal: 5, block: 3, gains: { power: 1 } } }, { name: 'Hit', damage: 8 }],
    });
    const fight = handOf([], { enemies: [enemy({ moves: [{ name: 'Wait' }] }), support] });
    const [helped] = endTurn(withFirst(fight, { health: 20 }), random).opponents;
    assert.deepEqual([helped.health, helped.block, helped.statuses.power], [27, 5, 1]);
    const alone = withFirst(fight, { health: 0 });
    assert.equal(nextMove(alone, alone.opponents[1]).name, 'Hit');
  });
});

describe('fog', () => {
  const at = (column: number, row: number): Tile => ({ column, row });
  /** A big room where the only enemy stands this many tiles in front of you. */
  const inFog = (away: number, changes: Partial<Enemy> = {}, options: Options = {}) =>
    withFirst(
      handOf([card(damage(6))], { size: { columns: 7, rows: 9 }, sight: 3, tile: at(3, 8), aimedAt: at(3, 8), enemies: [enemy(changes)], ...options }),
      { tile: at(3, 8 - away) },
    );

  test('enemies that cannot see you do not attack, and come looking', () => {
    assert.equal(endTurn(inFog(3), random).health, 24);
    const hidden = endTurn(inFog(6), random);
    assert.equal(hidden.health, 32);
    assert.deepEqual([hidden.opponents[0].tile, hidden.opponents[0].moved], [at(3, 4), 0]);
  });

  test('you cannot reach what you cannot see', () => {
    assert.equal(canPlay(inFog(3), card(damage(6))), true);
    assert.equal(canPlay(inFog(4), card(damage(6))), false);
    assert.equal(canPlay(inFog(4), card(damage(6), block(3))), true);
    assert.equal(healths(play({ ...inFog(4), hand: [card(damage(6, { all: true }), block(3))] }))[0], 40);
  });

  test('artillery fires from the fog, over cover, and stays where it is', () => {
    const crate: PlacedProp = { id: 'crate', tile: at(3, 7), hitsLeft: 2 };
    const fired = endTurn(inFog(6, { type: 'artillery' }, { props: [crate] }), random);
    assert.deepEqual([fired.health, fired.opponents[0].tile, fired.props[0].hitsLeft], [24, at(3, 2), 2]);
    assert.equal(fired.statuses.weaken, 2);
  });

  test('nobody goes down where you cannot see it', () => {
    const poisoned = (away: number) => endTurn(withFirst(inFog(away, { moves: [{ name: 'Wait' }] }), { health: 1, statuses: { poison: 5 } }), random);
    assert.deepEqual([poisoned(3).result, healths(poisoned(3))], ['won', [0]]);
    assert.deepEqual([poisoned(8).result, healths(poisoned(8))], ['fighting', [1]]);
  });

  test('the target moves to an enemy in sight', () => {
    const fight = handOf([], { size: { columns: 7, rows: 9 }, sight: 3, tile: at(3, 8), aimedAt: at(3, 8) });
    const apart = { ...fight, opponents: fight.opponents.map((o, i) => ({ ...o, tile: at(3, i === 0 ? 0 : 4) })) };
    assert.equal(chooseTarget(apart, 0).target, 0, 'no change');
    assert.equal(step(apart, at(3, 7), random).target, 1);
  });

  test('enemies find their way around props', () => {
    const wall = [2, 3, 4].map((column): PlacedProp => ({ id: 'crate', tile: at(column, 3), hitsLeft: 2 }));
    let fight = inFog(6, {}, { props: wall, maxHealth: 999, health: 999 });
    for (let turn = 0; turn < 8; turn++) fight = endTurn(fight, random);
    assert.ok(fight.opponents[0].tile.row > 3);
  });
});
