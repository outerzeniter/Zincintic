import { sessionWorth } from '../items/rewards.ts';
import { type Day, dayOf, seedFrom, weekOf } from './dates.ts';
import { formatMinutes } from './duration.ts';
import { inWeek, type LogEntry, onDay, totalMinutes } from './studyLog.ts';

export type Bounty = {
  /** Includes the day or week and the tier, so each can only be claimed once. */
  id: string;
  text: string;
  progress: number;
  goal: number;
  /** Counting from 1. Beating a tier opens the next one. */
  tier: number;
  /** Parts paid out. */
  reward: number;
  period: 'daily' | 'weekly';
};

type Kind = {
  key: string;
  text: (goal: string) => string;
  /** What each tier asks for. */
  goals: number[];
  /** The sessions it takes to reach a goal, which decide what it pays. */
  takes: (goal: number) => { sessions: number; minutes: number };
  /** The goals are minutes. */
  timed?: boolean;
  count: (log: LogEntry[]) => number;
};

/** A bounty pays what its sessions earned all over again, and higher tiers add this on top. */
const TIER_BONUS = [1, 1.25, 1.5, 2];
const LEAST_REWARD = 10;

export const TIERS = TIER_BONUS.length;

/** Time goals can be reached in any way, so they pay as if every session was this long. */
const inSessionsOf = (minutes: number) => (goal: number) => ({ sessions: goal / minutes, minutes });
const each = (minutes: number) => (goal: number) => ({ sessions: goal, minutes });

/** Shorter sessions don't count toward goals that count sessions, rooms or days. */
const COUNTS_FROM = 25;
const DAY_COUNTS_FROM = 45;
const SUBJECT_COUNTS_FROM = 120;

const long = (log: LogEntry[]) => log.filter(({ minutes }) => minutes >= COUNTS_FROM);
const rooms = (log: LogEntry[]) => long(log).filter(({ beaten }) => beaten).length;
const longest = (log: LogEntry[]) => Math.max(0, ...log.map(({ minutes }) => minutes));

/** How many days, subjects or anything else had at least this many minutes. */
function countWith(log: LogEntry[], from: number, keyOf: (entry: LogEntry) => string | null): number {
  const minutes = new Map<string, number>();
  for (const entry of log) {
    const key = keyOf(entry);
    if (key) minutes.set(key, (minutes.get(key) ?? 0) + entry.minutes);
  }
  return [...minutes.values()].filter((total) => total >= from).length;
}

const DAILY: Kind[] = [
  {
    key: 'sessions',
    text: (n) => `Finish ${n} of ${COUNTS_FROM} minutes or more`,
    goals: [1, 2, 4, 8],
    takes: each(COUNTS_FROM),
    count: (log) => long(log).length,
  },
  {
    key: 'time',
    text: (time) => `Study for ${time}`,
    goals: [30, 60, 120, 240],
    takes: inSessionsOf(30),
    timed: true,
    count: totalMinutes,
  },
  {
    key: 'one-sitting',
    text: (time) => `Study for ${time} in one session`,
    goals: [25, 50, 90, 180],
    takes: (goal) => ({ sessions: 1, minutes: goal }),
    timed: true,
    count: longest,
  },
  {
    key: 'rooms',
    text: (n) => `Clear ${n} with sessions of ${COUNTS_FROM} minutes or more`,
    goals: [1, 2, 4, 8],
    takes: each(COUNTS_FROM),
    count: rooms,
  },
  {
    key: 'tagged',
    text: (time) => `Study for ${time} with a subject tag`,
    goals: [25, 50, 100, 200],
    takes: inSessionsOf(COUNTS_FROM),
    timed: true,
    count: (log) => totalMinutes(log.filter(({ subject }) => subject)),
  },
];

const WEEKLY: Kind[] = [
  {
    key: 'days',
    text: (n) => `Study ${DAY_COUNTS_FROM} minutes on ${n}`,
    goals: [3, 4, 5, 7],
    takes: each(DAY_COUNTS_FROM),
    count: (log) => countWith(log, DAY_COUNTS_FROM, (e) => dayOf(e.endedAt)),
  },
  {
    key: 'week-time',
    text: (time) => `Study for ${time}`,
    goals: [300, 600, 900, 1500],
    takes: inSessionsOf(60),
    timed: true,
    count: totalMinutes,
  },
  {
    key: 'subjects',
    text: (n) => `Reach 2 hours in ${n}`,
    goals: [1, 2, 3, 5],
    takes: (goal) => ({ sessions: goal * 2, minutes: SUBJECT_COUNTS_FROM / 2 }),
    count: (log) => countWith(log, SUBJECT_COUNTS_FROM, (e) => e.subject),
  },
  {
    key: 'week-rooms',
    text: (n) => `Clear ${n} with sessions of ${COUNTS_FROM} minutes or more`,
    goals: [6, 12, 20, 32],
    takes: each(COUNTS_FROM),
    count: rooms,
  },
];

const UNITS: Record<string, [one: string, many: string]> = {
  sessions: ['session', 'sessions'],
  rooms: ['room', 'rooms'],
  days: ['day', 'different days'],
  subjects: ['subject', 'subjects'],
  'week-rooms': ['room', 'rooms'],
};

/** Two daily and two weekly goals, the same all day or all week, each at the first tier not claimed yet. */
export function bountiesFor(log: LogEntry[], today: Day, claimed: string[]): Bounty[] {
  const week = weekOf(today);
  return [
    ...pickTwo(DAILY, today).map((kind) => toBounty(kind, today, 'daily', onDay(log, today), claimed)),
    ...pickTwo(WEEKLY, week).map((kind) => toBounty(kind, week, 'weekly', inWeek(log, today), claimed)),
  ];
}

function toBounty(kind: Kind, start: Day, period: Bounty['period'], log: LogEntry[], claimed: string[]): Bounty {
  const { key, text, goals, takes, timed, count } = kind;
  const idOf = (index: number) => `${period} ${start} ${key} ${index + 1}`;
  const open = goals.findIndex((_, index) => !claimed.includes(idOf(index)));
  // Once every tier is claimed, the last one stays on the board.
  const index = open < 0 ? goals.length - 1 : open;
  const goal = goals[index];
  const { sessions, minutes } = takes(goal);
  return {
    id: idOf(index),
    text: text(timed ? formatMinutes(goal) : `${goal} ${UNITS[key][goal === 1 ? 0 : 1]}`),
    goal,
    tier: index + 1,
    reward: Math.max(LEAST_REWARD, Math.floor(sessions * sessionWorth(minutes) * TIER_BONUS[index])),
    period,
    progress: Math.min(goal, count(log)),
  };
}

function pickTwo(kinds: Kind[], day: Day): Kind[] {
  const seed = seedFrom(`bounty ${day}`);
  const first = seed % kinds.length;
  const second = (first + 1 + (Math.floor(seed / kinds.length) % (kinds.length - 1))) % kinds.length;
  return [kinds[first], kinds[second]];
}
