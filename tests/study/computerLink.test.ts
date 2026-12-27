import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { NEW_SAVE, type Save } from '../../src/game/save/save.ts';
import {
  endsWithGoodbye, GOODBYE, messageFor, newCode, readCode, readMessage, showCode, shownAt,
} from '../../src/game/study/computerLink.ts';
import { seeded } from '../helpers/seeded.ts';

const MINUTE = 60_000;
const random = seeded(4);
const code = () => newCode((below) => Math.floor(random() * below));

describe('the timer on a computer', () => {
  test('a code can be typed in any way, and mistakes are noticed', () => {
    for (let i = 0; i < 200; i++) {
      const right = code();
      assert.equal(readCode(showCode(right)), right);
      assert.equal(readCode(` ${right.toLowerCase().slice(0, 4)} ${right.slice(4)}`), right);
      const at = i % 8;
      const other = right[at] === 'A' ? 'B' : 'A';
      assert.equal(readCode(right.slice(0, at) + other + right.slice(at + 1)), null);
      const next = i % 7;
      if (right[next] !== right[next + 1]) {
        assert.equal(readCode(right.slice(0, next) + right[next + 1] + right[next] + right.slice(next + 2)), null);
      }
    }
    for (const bad of ['', 'ABC', 'O0O0-1111']) assert.equal(readCode(bad), null);
  });

  test('the phone says what its timer does, and nothing else', () => {
    const session = { startedAt: 0, endsAt: 50 * MINUTE, minutes: 50, pausedAt: null, pausesLeft: 1 };
    const say = (changes: Partial<Save>, now: number) => messageFor({ ...NEW_SAVE, ...changes }, now);
    assert.deepEqual(say({ session }, 10 * MINUTE), { state: 'studying', left: 2400, total: 3000, circuit: 'starter' });
    const paused = { ...session, pausedAt: 20 * MINUTE };
    assert.deepEqual(say({ session: paused }, 45 * MINUTE), { state: 'paused', left: 1800, total: 3000, circuit: 'starter' });
    const door = { state: 'open', class: 'charge', seed: 1, minutes: 50, eased: 0 } as const;
    assert.deepEqual(say({ door, breakEndsAt: 5 * MINUTE }, 0), { state: 'break', left: 300, total: 0, circuit: 'starter' });
    assert.equal(say({ circuit: 'dark' }, 0).circuit, 'dark');
    assert.equal(say({ door, breakEndsAt: 5 * MINUTE }, 6 * MINUTE).state, 'charged');
    assert.equal(say({}, 0).state, 'idle');
  });

  test('the computer counts down on its own, and forgets the end after a while', () => {
    const message = { state: 'studying', left: 600, total: 1500, circuit: 'starter' } as const;
    assert.deepEqual(shownAt(message, 0, MINUTE), { state: 'studying', left: 9 * MINUTE, total: 25 * MINUTE });
    assert.equal(shownAt(message, 0, 11 * MINUTE).state, 'charged');
    assert.equal(shownAt(message, 0, 60 * MINUTE).state, 'idle');
    assert.equal(shownAt({ ...message, state: 'paused' }, 0, 90 * MINUTE).left, 10 * MINUTE);
    assert.equal(shownAt({ ...message, state: 'break' }, 0, 11 * MINUTE).state, 'breakOver');
  });

  test('anything that is not ours is ignored', () => {
    for (const text of ['', 'hi', 'null', '[]', '{"state":"studying"}', '{"state":"x","left":1,"total":1}', '{"state":"studying","left":-1,"total":9}', '{"state":"studying","left":1e9,"total":9}']) {
      assert.equal(readMessage(text), null, text);
    }
    assert.deepEqual(readMessage('{"state":"idle","left":0,"total":0,"more":1}'), { state: 'idle', left: 0, total: 0, circuit: 'starter' });
    assert.equal(readMessage('{"state":"idle","left":0,"total":0,"circuit":"garden"}')!.circuit, 'garden');
    assert.equal(readMessage(GOODBYE), null);
  });

  test('the phone notices that the box was closed', () => {
    const line = (event: string, message?: string) => JSON.stringify({ event, message });
    assert.ok(endsWithGoodbye(`${line('open')}\n${line('message', GOODBYE)}\n`));
    assert.ok(!endsWithGoodbye(`${line('message', GOODBYE)}\n${line('message', '{"state":"idle"}')}\n`));
    assert.ok(!endsWithGoodbye(''));
  });
});
