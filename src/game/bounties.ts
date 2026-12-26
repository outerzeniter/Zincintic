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
  /** The goals are minutes. */
  timed?: boolean;
  count: (log: LogEntry[]) => number;
};

/** What each tier pays: about two and a half times the one before. */
const REWARDS = { daily: [5, 12, 30, 75], weekly: [20, 50, 125, 310] };

export const TIERS = REWARDS.daily.length;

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
  { key: 'sessions', text: (n) => `Finish ${n} of ${COUNTS_FROM} minutes or more`, goals: [1, 2, 4, 8], count: (log) => long(log).length },
  { key: 'time', text: (time) => `Study for ${time}`, goals: [30, 60, 120, 240], timed: true, count: totalMinutes },
  { key: 'one-sitting', text: (time) => `Study for ${time} in one session`, goals: [25, 50, 90, 180], timed: true, count: longest },
  { key: 'rooms', text: (n) => `Clear ${n} with sessions of ${COUNTS_FROM} minutes or more`, goals: [1, 2, 4, 8], count: rooms },
  { key: 'tagged', text: (time) => `Study for ${time} with a subject tag`, goals: [25, 50, 100, 200], timed: true, count: (log) => totalMinutes(log.filter(({ subject }) => subject)) },
];

const WEEKLY: Kind[] = [
  { key: 'days', text: (n) => `Study ${DAY_COUNTS_FROM} minutes on ${n}`, goals: [3, 4, 5, 7], count: (log) => countWith(log, DAY_COUNTS_FROM, (e) => dayOf(e.endedAt)) },
  { key: 'week-time', text: (time) => `Study for ${time}`, goals: [300, 600, 900, 1500], timed: true, count: totalMinutes },
  { key: 'subjects', text: (n) => `Reach 2 hours in ${n}`, goals: [1, 2, 3, 5], count: (log) => countWith(log, SUBJECT_COUNTS_FROM, (e) => e.subject) },
  { key: 'week-rooms', text: (n) => `Clear ${n} with sessions of ${COUNTS_FROM} minutes or more`, goals: [6, 12, 20, 32], count: rooms },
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
  const { key, text, goals, timed, count } = kind;
  const idOf = (index: number) => `${period} ${start} ${key} ${index + 1}`;
  const open = goals.findIndex((_, index) => !claimed.includes(idOf(index)));
  // Once every tier is claimed, the last one stays on the board.
  const index = open < 0 ? goals.length - 1 : open;
  const goal = goals[index];
  return {
    id: idOf(index),
    text: text(timed ? formatMinutes(goal) : `${goal} ${UNITS[key][goal === 1 ? 0 : 1]}`),
    goal,
    tier: index + 1,
    reward: REWARDS[period][index],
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
