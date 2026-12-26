import { type Day, dayOf, seedFrom, weekOf } from './dates.ts';
import { inWeek, type LogEntry, onDay, totalMinutes } from './studyLog.ts';

export type Bounty = {
  /** Includes the day or week, so it can only be claimed once. */
  id: string;
  text: string;
  progress: number;
  goal: number;
  /** Parts paid out. */
  reward: number;
  period: 'daily' | 'weekly';
};

type Kind = { key: string; text: string; goal: number; reward: number; count: (log: LogEntry[]) => number };

const distinct = (values: (string | null)[]) => new Set(values.filter(Boolean)).size;
const longest = (log: LogEntry[]) => Math.max(0, ...log.map((e) => e.minutes));
const wins = (log: LogEntry[]) => log.filter((e) => e.beaten).length;

const DAILY: Kind[] = [
  { key: 'two-sessions', text: 'Finish 2 sessions', goal: 2, reward: 6, count: (log) => log.length },
  { key: 'forty-minutes', text: 'Study for 40 minutes', goal: 40, reward: 6, count: totalMinutes },
  { key: 'one-charge', text: 'Study for 25 minutes in one session', goal: 25, reward: 5, count: longest },
  { key: 'one-win', text: 'Clear a room', goal: 1, reward: 5, count: wins },
  { key: 'tagged', text: 'Study something with a subject tag', goal: 1, reward: 4, count: (log) => distinct(log.map((e) => e.subject)) },
];

const WEEKLY: Kind[] = [
  { key: 'four-days', text: 'Study on 4 different days', goal: 4, reward: 25, count: (log) => distinct(log.map((e) => dayOf(e.endedAt))) },
  { key: 'five-hours', text: 'Study for 300 minutes', goal: 300, reward: 25, count: totalMinutes },
  { key: 'three-subjects', text: 'Study 3 different subjects', goal: 3, reward: 20, count: (log) => distinct(log.map((e) => e.subject)) },
  { key: 'six-rooms', text: 'Clear 6 rooms', goal: 6, reward: 20, count: wins },
];

/** Two daily and two weekly goals, the same all day or all week. */
export function bountiesFor(log: LogEntry[], today: Day): Bounty[] {
  const week = weekOf(today);
  return [
    ...pickTwo(DAILY, today).map((kind) => toBounty(kind, today, 'daily', onDay(log, today))),
    ...pickTwo(WEEKLY, week).map((kind) => toBounty(kind, week, 'weekly', inWeek(log, today))),
  ];
}

function toBounty(kind: Kind, start: Day, period: Bounty['period'], log: LogEntry[]): Bounty {
  const { key, text, goal, reward, count } = kind;
  return {
    id: `${period} ${start} ${key}`,
    text,
    goal,
    reward,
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
