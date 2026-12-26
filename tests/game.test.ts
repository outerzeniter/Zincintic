import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { placeOnCircuit } from '../src/game/circuit.ts';
import { formatMinutes, parseMinutes } from '../src/game/duration.ts';
import { ROOM_ENEMIES, SENTRY, SPARK_BUG } from '../src/game/enemies.ts';
import { canPlay, endTurn, nextMove, partsDropped, playCard, startFight, validTarget, type Fight } from '../src/game/fight.ts';
import { buildDeck, STARTING_ITEMS, type Card } from '../src/game/items.ts';
import { NEW_SAVE, update, type Save } from '../src/game/save.ts';
import { jaggedOutline } from '../src/ui/jagged.ts';

const MINUTE = 60_000;
const NOW = 1_800_000_000_000;

/** A repeatable stand-in for Math.random. */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function handOf(cards: Card[], changes: Partial<Fight> = {}): Fight {
  return { ...startFight([], [SENTRY], seeded(1)), hand: cards, ...changes };
}

const hit: Card = { id: 'hit', name: 'Hit', cost: 1, damage: 6 };
const guard: Card = { id: 'guard', name: 'Guard', cost: 1, block: 5 };
const scan: Card = { id: 'scan', name: 'Scan', cost: 0, draw: 2 };

describe('studying', () => {
  const studying = update(NEW_SAVE, { type: 'startSession', now: NOW, minutes: 25 });

  test('the door stays locked until the timer ends', () => {
    assert.equal(update(studying, { type: 'checkTimer', now: NOW + 25 * MINUTE - 1 }), studying);
  });

  test('finishing opens the door and counts the minutes, however late the game is opened', () => {
    const done = update(studying, { type: 'checkTimer', now: NOW + 300 * MINUTE });
    assert.equal(done.door, 'open');
    assert.equal(done.session, null);
    assert.equal(done.studiedMinutes, 25);
  });

  test('stopping early leaves the door locked and counts nothing', () => {
    assert.deepEqual(update(studying, { type: 'stopEarly' }), NEW_SAVE);
  });

  test('a second session cannot start while one is running or a door is open', () => {
    assert.equal(update(studying, { type: 'startSession', now: NOW + 1, minutes: 1 }), studying);
    const open: Save = { ...NEW_SAVE, door: 'open' };
    assert.equal(update(open, { type: 'startSession', now: NOW, minutes: 1 }), open);
  });
});

test('any whole number of minutes from 1 to 720 can be typed', () => {
  assert.equal(parseMinutes('37'), 37);
  assert.equal(parseMinutes('720'), 720);
  for (const bad of ['', '0', '721', '2.5', '-5', 'ten']) assert.equal(parseMinutes(bad), null);
  assert.equal(formatMinutes(90), '1 h 30 min');
  assert.equal(formatMinutes(120), '2 h');
});

describe('progress', () => {
  test('a fight only pays out once, behind an open door', () => {
    assert.equal(update(NEW_SAVE, { type: 'winFight', parts: 10 }), NEW_SAVE);
    const won = update({ ...NEW_SAVE, door: 'open' }, { type: 'winFight', parts: 10 });
    assert.equal(won.parts, 10);
    assert.equal(update(won, { type: 'winFight', parts: 10 }), won);
  });

  test('an upgrade costs parts and changes the deck', () => {
    const cleared: Save = { ...NEW_SAVE, door: 'cleared', parts: 10 };
    const upgraded = update(cleared, { type: 'upgrade', item: 'arc-blade' });
    assert.equal(upgraded.parts, 0);
    assert.equal(upgraded.items['arc-blade'], 2);
    assert.ok(buildDeck(upgraded.items).some((card) => card.id === 'arc-sweep'));
    assert.ok(!buildDeck(cleared.items).some((card) => card.id === 'arc-sweep'));
  });

  test('an upgrade needs enough parts and stops at the last level', () => {
    const poor: Save = { ...NEW_SAVE, door: 'cleared', parts: 9 };
    assert.equal(update(poor, { type: 'upgrade', item: 'arc-blade' }), poor);
    const maxed: Save = { ...poor, parts: 999, items: { ...STARTING_ITEMS, 'arc-blade': 3 } };
    assert.equal(update(maxed, { type: 'upgrade', item: 'arc-blade' }), maxed);
  });

  test('the next room is locked again', () => {
    const next = update({ ...NEW_SAVE, door: 'cleared' }, { type: 'nextRoom' });
    assert.equal(next.room, 2);
    assert.equal(next.door, 'locked');
  });
});

describe('the circuit', () => {
  test('six rooms make a lap, then the loop starts again', () => {
    assert.deepEqual(placeOnCircuit(1), { index: 0, lap: 1 });
    assert.deepEqual(placeOnCircuit(6), { index: 5, lap: 1 });
    assert.deepEqual(placeOnCircuit(7), { index: 0, lap: 2 });
  });

  test('jagged outlines never leave their box', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const numbers = jaggedOutline(160, 56, 5, seeded(seed)).match(/[\d.-]+/g)!.map(Number);
      assert.ok(numbers.every((n, i) => n >= 0 && n <= (i % 2 === 0 ? 160 : 56)));
    }
  });
});

describe('fighting', () => {
  test('damage goes through block first', () => {
    const fight = playCard(handOf([hit], { opponents: [{ enemy: SENTRY, health: 20, block: 4 }] }), 0, 0, seeded(1));
    assert.equal(fight.opponents[0].block, 0);
    assert.equal(fight.opponents[0].health, 18);
    assert.equal(fight.charge, 2);
  });

  test('a card that costs too much cannot be played', () => {
    const fight = handOf([hit], { charge: 0 });
    assert.equal(canPlay(fight, hit), false);
    assert.equal(playCard(fight, 0, 0, seeded(1)), fight);
  });

  test('block softens the enemy move, then runs out', () => {
    const blocked = playCard(handOf([guard]), 0, 0, seeded(1));
    const after = endTurn(blocked, seeded(1));
    assert.equal(after.health, blocked.health - 3);
    assert.equal(after.block, 0);
    assert.equal(after.charge, 3);
    assert.equal(nextMove(after, after.opponents[0]).name, 'Shield up');
  });

  test('drawing reshuffles the discard pile without the card being played', () => {
    const fight = playCard(handOf([scan], { discard: [hit] }), 0, 0, seeded(1));
    assert.deepEqual(fight.hand, [hit]);
    assert.deepEqual(fight.discard, [scan]);
  });

  test('health at zero ends the fight', () => {
    assert.equal(playCard(handOf([hit], { opponents: [{ enemy: SENTRY, health: 6, block: 0 }] }), 0, 0, seeded(1)).result, 'won');
    assert.equal(endTurn(handOf([], { health: 8 }), seeded(1)).result, 'lost');
  });

  test('a card hits the chosen enemy, unless that one is already beaten', () => {
    const pair = startFight([], [SENTRY, SPARK_BUG], seeded(1));
    const aimed = playCard({ ...pair, hand: [hit] }, 0, 1, seeded(1));
    assert.deepEqual(aimed.opponents.map((o) => o.health), [SENTRY.health, SPARK_BUG.health - 6]);
    const beaten = { ...pair, opponents: [pair.opponents[0], { ...pair.opponents[1], health: 0 }] };
    assert.equal(validTarget(beaten, 1), 0);
  });

  test('a sweep hits everyone, and the fight lasts until all are beaten', () => {
    const sweep: Card = { id: 'sweep', name: 'Sweep', cost: 1, damage: 16, hitsAll: true };
    const pair = startFight([], [SENTRY, SPARK_BUG], seeded(1));
    const after = playCard({ ...pair, hand: [sweep] }, 0, 0, seeded(1));
    assert.deepEqual(after.opponents.map((o) => o.health), [SENTRY.health - 16, 0]);
    assert.equal(after.result, 'fighting');
    assert.equal(endTurn(after, seeded(1)).health, after.health - 8, 'a beaten enemy cannot attack');
    assert.equal(partsDropped(after), 10);
  });

  test('no cards are lost or copied over a long fight', () => {
    const random = seeded(7);
    let fight = startFight(buildDeck(STARTING_ITEMS), [{ ...SENTRY, health: 9999 }], random);
    for (let turn = 0; turn < 3; turn++) {
      while (fight.hand.some((card) => canPlay(fight, card))) {
        fight = playCard(fight, fight.hand.findIndex((card) => canPlay(fight, card)), 0, random);
      }
      fight = endTurn(fight, random);
    }
    assert.equal(fight.drawPile.length + fight.hand.length + fight.discard.length, 10);
  });

  test('the first fight rewards blocking the big hit', () => {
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
  let fight = startFight(buildDeck(STARTING_ITEMS), ROOM_ENEMIES, random);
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
