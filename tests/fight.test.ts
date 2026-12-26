import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import type { Area, Tile } from '../src/game/board.ts';
import {
  block, burn, charge, chill, cleanse, damage, delay, describePerk, draw, echo, type Effect, enhance, heal, keep, type Perk,
  poison, power, rush, shock, thorns, weaken,
} from '../src/game/effects.ts';
import { CIRCUITS, enemiesFor } from '../src/game/circuits.ts';
import { describeMove, ENEMIES, type Enemy, type Move } from '../src/game/enemies.ts';
import {
  canPlay, chooseTarget, endTurn, type Fight, isAttack, nextMove, playCard, playTurn, reachableTiles, shoot,
  startFight, step,
} from '../src/game/fight.ts';
import { type Card, equipment, STARTING_ITEMS, STARTING_LOADOUT } from '../src/game/items.ts';
import type { PlacedProp } from '../src/game/props.ts';
import type { Statuses } from '../src/game/statuses.ts';
import { mixStatuses, REACTIONS } from '../src/game/synthesis.ts';
import { ENEMY_TYPES } from '../src/game/types.ts';
import { seeded } from './seeded.ts';

const random = seeded(1);

// Plain enemies without a type's extras getting in the way: a void enemy only reacts to shock and chill.
const enemy = (changes: Partial<Enemy> = {}): Enemy => ({
  id: 'test', name: 'Test', type: 'void', health: 40, moves: [{ name: 'Hit', damage: 8 }], ...changes,
});

const card = (...effects: Effect[]): Card => ({ id: 'test', name: 'Test', cost: 1, effects });
const perk = (when: Perk['when'], effects: Effect[], every?: number): Perk => ({ name: 'Perk', when, effects, every });

type Options = Partial<Fight> & { enemies?: Enemy[]; withPerks?: Perk[] };

function handOf(hand: Card[], { enemies = [enemy(), enemy()], withPerks, ...changes }: Options = {}): Fight {
  const fight = startFight({ deck: [], perks: withPerks, enemies, maxHealth: 32 }, random);
  return { ...fight, hand, ...changes };
}

const withFirst = (fight: Fight, changes: Partial<Fight['opponents'][0]>): Fight => ({
  ...fight,
  opponents: fight.opponents.map((opponent, i) => (i === 0 ? { ...opponent, ...changes } : opponent)),
});

const healths = (fight: Fight) => fight.opponents.map(({ health }) => health);
const play = (fight: Fight) => playCard(fight, 0, random);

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
    for (const { id, moves } of Object.values(ENEMIES)) {
      assert.ok(new Set(moves.map(({ name }) => name)).size >= 3, id);
      assert.ok(moves.some(({ damage: hit, inflicts }) => hit || inflicts), `${id} never attacks`);
      assert.ok(moves.some(({ block: guard, heal: mend }) => guard || mend), `${id} never defends`);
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
    const elements = ['burn', 'poison', 'shock', 'chill'] as const;
    for (const a of elements) {
      for (const b of elements) {
        if (a >= b) continue;
        assert.equal(REACTIONS.filter(({ of }) => of.includes(a) && of.includes(b)).length, 1, `${a} and ${b}`);
      }
    }
    const { statuses } = mixStatuses({ burn: 3, poison: 3 }, { shock: 3, chill: 3 });
    assert.ok(elements.filter((id) => statuses[id]).length <= 1);
  });

  test('enemies can strengthen themselves and hurt you through block', () => {
    const moves = [{ name: 'Rev', gains: { power: 2 }, inflicts: { burn: 4 } }, { name: 'Hit', damage: 5 }];
    const after = endTurn(handOf([], { block: 50, enemies: [enemy({ moves })] }), random);
    assert.equal(after.statuses.burn, 4);
    assert.equal(nextMove(after, after.opponents[0]).damage, 7);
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

describe('turns', () => {
  test('each enemy moves in turn, and the steps lead to the same end', () => {
    const fight = handOf([], { enemies: [enemy({ moves: [{ name: 'A', damage: 3 }] }), enemy({ moves: [{ name: 'B', block: 4 }] })] });
    const { steps, fight: end } = playTurn(fight, seeded(5));
    assert.deepEqual(steps.map((step) => [step.enemy, step.move.name, step.fight.health]), [[0, 'A', 29], [1, 'B', 29]]);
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
    assert.equal(endTurn(twice, random).stepped, false);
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

  test('weapons hit a quarter harder from the distance they are made for', () => {
    const hit = (reach: Card['reach'], row: number) =>
      40 - healths(play(withFirst(handOf([{ ...card(damage(6)), reach }]), { tile: at(2, row) })))[0];
    assert.deepEqual([hit('close', 2), hit('close', 1), hit('far', 0), hit('far', 1), hit(undefined, 2)], [8, 6, 8, 6, 6]);
  });

  test('enemies come closer to attack, back off to defend, and leave the front row to you', () => {
    const moved = (row: number, move: Move) => {
      const fight = withFirst(handOf([], { enemies: [enemy({ moves: [move] })] }), { tile: at(2, row) });
      return endTurn(fight, random).opponents[0].tile;
    };
    assert.deepEqual(moved(0, { name: 'Hit', damage: 1 }), at(2, 1));
    assert.deepEqual(moved(2, { name: 'Hit', damage: 1 }), at(2, 2));
    assert.notDeepEqual(moved(1, { name: 'Guard', block: 1 }), at(2, 1));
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

describe('turn order', () => {
  const three = (hand: Card[]) => handOf(hand, { enemies: [enemy(), enemy(), enemy()], health: 99 });

  test('enemies act in order, and those after you wait a turn', () => {
    const fight = three([card(delay(1))]);
    assert.deepEqual(fight.order, [0, 1, 2, 'you']);
    assert.deepEqual(play(fight).order, [1, 0, 2, 'you']);
    const late = play(three([card(delay(3))]));
    assert.deepEqual(late.order, [1, 2, 'you', 0]);
    const next = playTurn(late, random);
    assert.deepEqual(next.steps.map((step) => step.enemy), [1, 2]);
    assert.deepEqual(next.fight.order, [0, 1, 2, 'you']);
    assert.deepEqual(playTurn(next.fight, random).steps.map((step) => step.enemy), [0, 1, 2]);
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

describe('the first room', () => {
  test('rewards blocking the big hit', () => {
    const watchful = winRate(true);
    const reckless = winRate(false);
    console.log(`starter deck wins: ${watchful}% when blocking, ${reckless}% when only attacking`);
    assert.ok(watchful >= 85, `blocking wins ${watchful}%`);
    assert.ok(watchful > reckless);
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
  const { deck, perks, maxHealth } = equipment(STARTING_ITEMS, STARTING_LOADOUT);
  const enemies = enemiesFor(CIRCUITS[0], 0, { room: 0, classId: 'charge', seed: 0 });
  let fight = startFight({ deck, perks, enemies, maxHealth }, random);
  while (fight.result === 'fighting') {
    const incoming = fight.opponents
      .filter((opponent) => opponent.health > 0)
      .reduce((total, opponent) => total + (nextMove(fight, opponent).damage ?? 0), 0);
    const amount = (card: Card, type: Effect['type']) => card.effects.find((e) => e.type === type)?.amount ?? 0;
    const value = (card: Card) => {
      if (!canPlay(fight, card)) return -1;
      if (amount(card, 'draw')) return 100;
      if (!isAttack(card)) return !blocks ? -1 : incoming - fight.block >= 7 ? 20 : 1;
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
