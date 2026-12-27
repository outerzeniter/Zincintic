// How the phone tells the desktop app (desktop/) what the timer says. Both sides use this file.
//
// They never talk to each other directly. The desktop app makes up a code, and both use it to name a
// channel on a public relay. The phone posts there whenever the timer changes, and the desktop app
// counts down on its own from that. Anyone with the code could see the timer, so nothing else is sent.

import type { Save } from '../save/save.ts';
import type { CircuitId } from '../world/circuits.ts';

export const RELAY = 'https://ntfy.sh';

/** Without 0, 1, I, L and O, which look too much alike. 31 of them, a prime, so that checkOf works. */
const LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const LENGTH = 8;

/** The last letter follows from the others, so a mistyped code is noticed on the phone. */
function checkOf(letters: string): string {
  const sum = [...letters].reduce((total, letter, index) => total + LETTERS.indexOf(letter) * (index + 2), 0);
  return LETTERS[sum % LETTERS.length];
}

/** `random` gives a whole number below what it is given. It has to be hard to guess. */
export function newCode(random: (below: number) => number): string {
  const letters = Array.from({ length: LENGTH - 1 }, () => LETTERS[random(LETTERS.length)]).join('');
  return letters + checkOf(letters);
}

/** The code as it is stored, from however it was typed. Null when it can't be right. */
export function readCode(typed: string): string | null {
  const code = typed.toUpperCase().replace(/[\s-]/g, '');
  const known = code.length === LENGTH && [...code].every((letter) => LETTERS.includes(letter));
  return known && checkOf(code.slice(0, -1)) === code.at(-1) ? code : null;
}

/** Such as K7QF-2MXP. */
export const showCode = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`;

export const channelOf = (code: string) => `zincintic-${code}`;

/**
 * studying, paused, break: `left` and `total` are in seconds. The total of a break is 0, for not known.
 * charged: the session is done and the room behind the door is waiting.
 * idle: nothing is going on. off: the phone was disconnected.
 */
const STATES = ['studying', 'paused', 'break', 'charged', 'idle', 'off'] as const;
export type TimerState = (typeof STATES)[number];
/** `circuit` is the one being explored, which the box takes its colors from. */
export type TimerMessage = { state: TimerState; left: number; total: number; circuit: CircuitId };

const still = (state: TimerState, circuit: CircuitId): TimerMessage => ({ state, left: 0, total: 0, circuit });
export const disconnected = (circuit: CircuitId) => still('off', circuit);

/** What the computer says when it is closed for good. Its code is gone after that. */
export const GOODBYE = JSON.stringify({ state: 'closed' });

/** Whether the last thing on a channel, as the relay gives it, is the computer's goodbye. */
export const endsWithGoodbye = (answer: string): boolean =>
  answer
    .split('\n')
    .filter((line) => line.trim())
    .map((line) => JSON.parse(line))
    .findLast(({ event }) => event === 'message')?.message === GOODBYE;

type Timer = Pick<Save, 'circuit' | 'session' | 'breakEndsAt' | 'door'>;

/** What the phone says about its timer. */
export function messageFor({ circuit, session, breakEndsAt, door }: Timer, now: number): TimerMessage {
  const secondsUntil = (time: number, from: number) => Math.max(0, Math.round((time - from) / 1000));
  if (session) {
    const { pausedAt, endsAt, minutes } = session;
    return {
      state: pausedAt ? 'paused' : 'studying',
      left: secondsUntil(endsAt, pausedAt ?? now),
      total: minutes * 60,
      circuit,
    };
  }
  if (breakEndsAt !== null && breakEndsAt > now) {
    return { state: 'break', left: secondsUntil(breakEndsAt, now), total: 0, circuit };
  }
  return still(door.state === 'open' ? 'charged' : 'idle', circuit);
}

const THEMED: CircuitId[] = ['starter', 'coolant', 'garden', 'dark'];

/** Null when it isn't one of ours. Anyone could post to a channel, so don't trust what it says. */
export function readMessage(text: string): TimerMessage | null {
  try {
    const { state, left, total, circuit } = JSON.parse(text);
    const seconds = [left, total].every((value) => Number.isFinite(value) && value >= 0 && value <= 86_400);
    return STATES.includes(state) && seconds ? { state, left, total, circuit: THEMED.includes(circuit) ? circuit : 'starter' } : null;
  } catch {
    return null;
  }
}

/** How long the end of a session or break stays on the computer. The phone may be asleep by then. */
const SHOW_END_FOR = 30 * 60_000;

export type Shown = { state: TimerState | 'breakOver'; left: number; total: number };

/** What the computer shows, in milliseconds, for a message that was true at the time `since`. */
export function shownAt({ state, left, total }: TimerMessage, since: number, now: number): Shown {
  const gone = state === 'studying' || state === 'break' ? now - since : 0;
  const rest = left * 1000 - gone;
  if (gone > 0 && rest <= 0) {
    const ended = state === 'break' ? 'breakOver' : 'charged';
    return { state: -rest < SHOW_END_FOR ? ended : 'idle', left: 0, total: 0 };
  }
  return { state, left: rest, total: total * 1000 };
}
