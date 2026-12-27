import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { NEW_SAVE, pausesFor } from '../../src/game/save/save.ts';
import { type Action, update } from '../../src/game/save/update.ts';
import { breakMinutes } from '../../src/game/study/breaks.ts';
import {
  formatClock, formatMinutes, MAX_MINUTES, MIN_MINUTES, MINUTE_STEP, snapMinutes,
} from '../../src/game/study/duration.ts';
import { classFor } from '../../src/game/world/classes.ts';
import { leave, MINUTE, NOW, run, study, win } from '../helpers/save.ts';

test('the clock shows hours only while there are some', () => {
  const shown = [299 * 60_000, 90 * 60_000 - 1000, 60 * 60_000, 60 * 60_000 - 1000, 5000, -5].map(formatClock);
  assert.deepEqual(shown, ['4:59:00', '1:29:59', '1:00:00', '59:59', '0:05', '0:00']);
});

describe('studying', () => {
  const studying = run(NEW_SAVE, { type: 'startSession', now: NOW, minutes: 25, pulses: 1 });

  test('the door stays locked until the timer ends', () => {
    assert.equal(update(studying, { type: 'checkTimer', now: NOW + 25 * MINUTE - 1 }), studying);
  });

  test('finishing opens the door and logs the session, however late the game is opened', () => {
    const done = update(studying, { type: 'checkTimer', now: NOW + 300 * MINUTE });
    assert.ok(done.door.state === 'open' && done.door.class === 'charge');
    assert.equal(done.session, null);
    assert.equal(done.log[0].minutes, 25);
    assert.equal(done.log[0].endedAt, NOW + 25 * MINUTE);
    assert.equal(done.breakEndsAt, NOW + 310 * MINUTE, 'the break starts on return');
  });

  test('stopping early leaves the door locked and logs nothing', () => {
    assert.deepEqual(update(studying, { type: 'stopEarly' }), NEW_SAVE);
  });

  test('pausing stops the timer, and resuming adds the time back', () => {
    const paused = update(studying, { type: 'pause', now: NOW + 10 * MINUTE });
    assert.equal(update(paused, { type: 'checkTimer', now: NOW + 500 * MINUTE }), paused);
    const resumed = update(paused, { type: 'resume', now: NOW + 40 * MINUTE });
    assert.equal(resumed.session!.endsAt, NOW + 55 * MINUTE);
    assert.equal(update(resumed, { type: 'pause', now: NOW + 41 * MINUTE }), resumed, 'one pause under an hour');
    const done = update(resumed, { type: 'checkTimer', now: NOW + 55 * MINUTE });
    assert.equal(done.log[0].minutes, 25, 'paused time does not count as studying');
  });

  test('there is one pause, and one more for each full hour', () => {
    assert.deepEqual([5, 55, 60, 119, 120, 300].map(pausesFor), [1, 1, 2, 2, 3, 6]);
  });

  test('a session cannot start while one is running or a door is open', () => {
    const start: Action = { type: 'startSession', now: NOW, minutes: 1, pulses: 1 };
    assert.equal(update(studying, start), studying);
    const open = run(NEW_SAVE, ...study(25));
    assert.equal(update(open, start), open);
  });

  test('session classes start at 25, 50 and 90 minutes', () => {
    const names = [1, 24, 25, 49, 50, 89, 90, 720].map((minutes) => classFor(minutes).id);
    assert.deepEqual(names, ['spark', 'spark', 'charge', 'charge', 'surge', 'surge', 'overload', 'overload']);
  });

  test('a Pulse run counts each session and ends after the last room', () => {
    const first = run(NEW_SAVE, ...study(25, NOW, 2));
    assert.deepEqual(first.pulse, { minutes: 25, total: 2, done: 1 });
    const between = run(first, win, leave);
    assert.equal(between.pulse?.done, 1);
    assert.equal(run(between, { type: 'endPulseRun' }).pulse, null);
    assert.equal(run(between, ...study(25), win, leave).pulse, null);
  });

  test('breaks follow the chosen style', () => {
    assert.equal(breakMinutes('fixed', 7, 90), 7);
    assert.equal(breakMinutes('flexible', 7, 50), 10);
    assert.equal(breakMinutes('flexible', 7, 5), 3);
    assert.equal(breakMinutes('own', 7, 50), null);
  });

  test('study time goes from 5 minutes to 5 hours in steps of 5', () => {
    assert.deepEqual([MIN_MINUTES, MAX_MINUTES, MINUTE_STEP], [5, 300, 5]);
    assert.deepEqual([-20, 1, 7, 8, 37, 299, 900].map(snapMinutes), [5, 5, 5, 10, 35, 300, 300]);
    const quick = update(NEW_SAVE, { type: 'startSession', now: NOW, minutes: 1, pulses: 1 });
    assert.equal(quick.session!.endsAt, NOW + 5 * MINUTE, 'a shorter session cannot be started');
    assert.equal(formatMinutes(90), '1 h 30 min');
    assert.equal(formatMinutes(120), '2 h');
  });
});
