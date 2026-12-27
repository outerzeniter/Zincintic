import { sessionWorth } from '../items/rewards.ts';
import { type Day, dayOf, daysBetween, weekOf } from './dates.ts';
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
  goals: [number, number, number, number];
  /** What the goals count, one and many. Left out when they are minutes. */
  unit?: [one: string, many: string];
  /** The sessions it takes to reach a goal, which decide what it pays. */
  takes: (goal: number) => { sessions: number; minutes: number };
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

const atLeast = (minutes: number) => (log: LogEntry[]) => log.filter((entry) => entry.minutes >= minutes);
const long = atLeast(COUNTS_FROM);
const cleared = (log: LogEntry[]) => log.filter(({ beaten }) => beaten).length;
/** The longest sessions added up. */
const longest = (log: LogEntry[], count: number) =>
  log.map(({ minutes }) => minutes).sort((a, b) => b - a).slice(0, count).reduce((sum, minutes) => sum + minutes, 0);

/** The minutes for each day, subject or anything else. */
function minutesBy(log: LogEntry[], keyOf: (entry: LogEntry) => string | null): number[] {
  const minutes = new Map<string, number>();
  for (const entry of log) {
    const key = keyOf(entry);
    if (key) minutes.set(key, (minutes.get(key) ?? 0) + entry.minutes);
  }
  return [...minutes.values()];
}

const countWith = (log: LogEntry[], from: number, keyOf: (entry: LogEntry) => string | null) =>
  minutesBy(log, keyOf).filter((total) => total >= from).length;

const day = ({ endedAt }: LogEntry) => dayOf(endedAt);
const subject = (entry: LogEntry) => entry.subject;
const task = (entry: LogEntry) => entry.task;
const hour = ({ endedAt }: LogEntry) => new Date(endedAt).getHours();
/** Sessions that ended between these hours. */
const between = (from: number, to: number) => (log: LogEntry[]) =>
  log.filter((entry) => hour(entry) >= from && hour(entry) < to);
const isWeekend = ({ endedAt }: LogEntry) => [0, 6].includes(new Date(endedAt).getDay());

const SESSIONS: Kind['unit'] = ['session', 'sessions'];
const ROOMS: Kind['unit'] = ['room', 'rooms'];
const DAYS: Kind['unit'] = ['day', 'different days'];
const SUBJECTS: Kind['unit'] = ['subject', 'different subjects'];
const TASKS: Kind['unit'] = ['task', 'different tasks'];
const ENEMIES: Kind['unit'] = ['enemy', 'enemies'];

type Goals = Kind['goals'];

/** Study for some time, of which only `part` of the log counts. */
const time = (
  key: string,
  text: Kind['text'],
  goals: Goals,
  part: (log: LogEntry[]) => LogEntry[] = (log) => log,
  sessionsOf = COUNTS_FROM,
): Kind => ({ key, text, goals, takes: inSessionsOf(sessionsOf), count: (log) => totalMinutes(part(log)) });

/** Finish a number of sessions that are at least this long. */
const sessions = (key: string, minutes: number, goals: Goals): Kind => ({
  key,
  text: (n) => `Finish ${n} of ${minutes} minutes or more`,
  goals,
  unit: SESSIONS,
  takes: each(minutes),
  count: (log) => atLeast(minutes)(log).length,
});

const rooms = (key: string, minutes: number, goals: Goals): Kind => ({
  key,
  text: (n) => `Clear ${n} with sessions of ${minutes} minutes or more`,
  goals,
  unit: ROOMS,
  takes: each(minutes),
  count: (log) => cleared(atLeast(minutes)(log)),
});

/** Spread your time over days, subjects or tasks. */
const spread = (
  key: string,
  text: Kind['text'],
  unit: Kind['unit'],
  minutes: number,
  goals: Goals,
  keyOf: (entry: LogEntry) => string | null,
): Kind => ({ key, text, goals, unit, takes: each(minutes), count: (log) => countWith(log, minutes, keyOf) });

/** The room needs about one session for every three enemies. */
const enemies = (key: string, goals: Goals): Kind => ({
  key,
  text: (n) => `Beat ${n} in rooms you opened with ${COUNTS_FROM} minutes or more`,
  goals,
  unit: ENEMIES,
  takes: (goal) => ({ sessions: goal / 3, minutes: COUNTS_FROM }),
  count: (log) => long(log).reduce((sum, { beaten = [] }) => sum + beaten.length, 0),
});

const tagged = (log: LogEntry[]) => log.filter(subject);
const onTasks = (log: LogEntry[]) => log.filter(task);
const PARTS_OF_DAY = [10, 14, 18];

/**
 * Two are on the board at a time, in this order, so all of them come by before one returns. Keep their
 * number even. To add some, only the key has to be new: it is how the game knows what was claimed.
 */
export const DAILY: Kind[] = [
  sessions('sessions', COUNTS_FROM, [1, 2, 4, 8]),
  time('tagged', (t) => `Study for ${t} with a subject tag`, [25, 50, 100, 200], tagged),
  {
    key: 'one-sitting',
    text: (t) => `Study for ${t} in one session`,
    goals: [25, 50, 90, 180],
    takes: (goal) => ({ sessions: 1, minutes: goal }),
    count: (log) => longest(log, 1),
  },
  spread('two-subjects', (n) => `Study ${COUNTS_FROM} minutes in ${n}`, SUBJECTS, COUNTS_FROM, [1, 2, 3, 4], subject),
  time('before-noon', (t) => `Study for ${t} before noon`, [25, 50, 90, 150], between(0, 12)),
  rooms('rooms', COUNTS_FROM, [1, 2, 4, 8]),
  time('time', (t) => `Study for ${t}`, [30, 60, 120, 240], undefined, 30),
  spread('tasks', (n) => `Study ${COUNTS_FROM} minutes for ${n} on your route`, TASKS, COUNTS_FROM, [1, 2, 3, 4], task),
  sessions('sessions-50', 50, [1, 2, 3, 4]),
  time('afternoon', (t) => `Study for ${t} between noon and 6 PM`, [25, 50, 90, 180], between(12, 18)),
  enemies('enemies', [3, 6, 12, 24]),
  {
    key: 'one-subject',
    text: (t) => `Study one subject for ${t}`,
    goals: [30, 60, 120, 180],
    takes: inSessionsOf(30),
    count: (log) => Math.max(0, ...minutesBy(log, subject)),
  },
  time('evening', (t) => `Study for ${t} after 6 PM`, [25, 50, 90, 150], between(18, 24)),
  rooms('rooms-50', 50, [1, 2, 3, 4]),
  time('task-time', (t) => `Study for ${t} on tasks from your route`, [25, 50, 100, 200], onTasks),
  {
    key: 'two-longest',
    text: (t) => `Reach ${t} with your two longest sessions`,
    goals: [60, 100, 180, 300],
    takes: (goal) => ({ sessions: 2, minutes: goal / 2 }),
    count: (log) => longest(log, 2),
  },
  {
    key: 'parts-of-day',
    text: (n) => `Study ${COUNTS_FROM} minutes in ${n}: before 10, 10 to 2, 2 to 6, after 6`,
    goals: [1, 2, 3, 4],
    unit: ['part of the day', 'parts of the day'],
    takes: each(COUNTS_FROM),
    count: (log) => countWith(log, COUNTS_FROM, (e) => `part ${PARTS_OF_DAY.filter((from) => hour(e) >= from).length}`),
  },
  sessions('sessions-90', 90, [1, 2, 3, 4]),
  {
    key: 'tagged-sessions',
    text: (n) => `Finish ${n} of ${COUNTS_FROM} minutes or more with a subject tag`,
    goals: [1, 2, 4, 6],
    unit: SESSIONS,
    takes: each(COUNTS_FROM),
    count: (log) => long(tagged(log)).length,
  },
  time('early', (t) => `Study for ${t} before 10 AM`, [25, 50, 75, 120], between(0, 10)),
  rooms('rooms-75', 75, [1, 2, 3, 4]),
  time('after-school', (t) => `Study for ${t} after 4 PM`, [25, 50, 100, 180], between(16, 24)),
  {
    key: 'three-longest',
    text: (t) => `Reach ${t} with your three longest sessions`,
    goals: [75, 150, 270, 420],
    takes: (goal) => ({ sessions: 3, minutes: goal / 3 }),
    count: (log) => longest(log, 3),
  },
  {
    key: 'task-sessions',
    text: (n) => `Finish ${n} of ${COUNTS_FROM} minutes or more for tasks on your route`,
    goals: [1, 2, 3, 5],
    unit: SESSIONS,
    takes: each(COUNTS_FROM),
    count: (log) => long(onTasks(log)).length,
  },
  time('focus-time', (t) => `Study for ${t} in sessions of 50 minutes or more`, [50, 100, 150, 250], atLeast(50), 50),
  sessions('sessions-35', 35, [1, 2, 3, 5]),
];

export const WEEKLY: Kind[] = [
  spread('days', (n) => `Study 45 minutes on ${n}`, DAYS, 45, [3, 4, 5, 7], day),
  time('week-tagged', (t) => `Study for ${t} with a subject tag`, [240, 480, 720, 1200], tagged, 45),
  time('week-time', (t) => `Study for ${t}`, [300, 600, 900, 1500], undefined, 60),
  {
    key: 'subjects',
    text: (n) => `Reach 2 hours in ${n}`,
    goals: [1, 2, 3, 5],
    unit: SUBJECTS,
    takes: (goal) => ({ sessions: goal * 2, minutes: 60 }),
    count: (log) => countWith(log, 120, subject),
  },
  rooms('week-rooms', COUNTS_FROM, [6, 12, 20, 32]),
  time('week-before-noon', (t) => `Study for ${t} before noon`, [120, 240, 420, 600], between(0, 12), 45),
  sessions('week-sessions-50', 50, [3, 6, 10, 16]),
  spread('week-tasks', (n) => `Study an hour for ${n} on your route`, TASKS, 60, [1, 2, 3, 5], task),
  spread('days-90', (n) => `Study 90 minutes on ${n}`, DAYS, 90, [2, 3, 4, 6], day),
  enemies('week-enemies', [20, 40, 70, 110]),
  time('weekend', (t) => `Study for ${t} on the weekend`, [60, 120, 240, 360], (log) => log.filter(isWeekend), 45),
  {
    key: 'week-one-subject',
    text: (t) => `Study one subject for ${t}`,
    goals: [180, 300, 480, 720],
    takes: inSessionsOf(45),
    count: (log) => Math.max(0, ...minutesBy(log, subject)),
  },
  {
    key: 'week-one-sitting',
    text: (t) => `Study for ${t} in one session`,
    goals: [60, 90, 150, 240],
    takes: (goal) => ({ sessions: 1, minutes: goal }),
    count: (log) => longest(log, 1),
  },
  spread('morning-days', (n) => `Study ${COUNTS_FROM} minutes before noon on ${n}`, DAYS, COUNTS_FROM, [2, 3, 5, 7], (e) =>
    hour(e) < 12 ? day(e) : null,
  ),
  time('week-evening', (t) => `Study for ${t} after 6 PM`, [120, 240, 420, 600], between(18, 24), 45),
  rooms('week-rooms-50', 50, [3, 6, 10, 16]),
  time('week-task-time', (t) => `Study for ${t} on tasks from your route`, [180, 360, 600, 900], onTasks, 45),
  sessions('week-sessions', COUNTS_FROM, [6, 12, 20, 32]),
  {
    key: 'best-day',
    text: (t) => `Study for ${t} in one day`,
    goals: [120, 180, 270, 360],
    takes: inSessionsOf(60),
    count: (log) => Math.max(0, ...minutesBy(log, day)),
  },
  spread('week-subjects-1h', (n) => `Study an hour in ${n}`, SUBJECTS, 60, [2, 3, 4, 6], subject),
  time('weekdays', (t) => `Study for ${t} from Monday to Friday`, [240, 480, 720, 1200], (log) => log.filter((e) => !isWeekend(e)), 45),
  sessions('week-sessions-90', 90, [2, 4, 6, 9]),
  spread('days-25', (n) => `Study ${COUNTS_FROM} minutes on ${n}`, DAYS, COUNTS_FROM, [4, 5, 6, 7], day),
  time('week-afternoon', (t) => `Study for ${t} between noon and 6 PM`, [120, 240, 420, 600], between(12, 18), 45),
  spread('evening-days', (n) => `Study ${COUNTS_FROM} minutes after 6 PM on ${n}`, DAYS, COUNTS_FROM, [2, 3, 5, 7], (e) =>
    hour(e) >= 18 ? day(e) : null,
  ),
  {
    key: 'double-days',
    text: (n) => `Finish 2 sessions of ${COUNTS_FROM} minutes or more on ${n}`,
    goals: [2, 3, 4, 6],
    unit: DAYS,
    takes: (goal) => ({ sessions: goal * 2, minutes: COUNTS_FROM }),
    count: (log) => {
      const days = long(log).map(day);
      return new Set(days.filter((each, index) => days.indexOf(each) !== index)).size;
    },
  },
];

/** Two daily and two weekly goals, the same all day or all week. Each is at the first tier not claimed yet. */
export function bountiesFor(log: LogEntry[], today: Day, claimed: string[]): Bounty[] {
  const week = weekOf(today);
  return [
    ...pickTwo(DAILY, daysBetween(FIRST_WEEK, today)).map((kind) => toBounty(kind, today, 'daily', onDay(log, today), claimed)),
    ...pickTwo(WEEKLY, daysBetween(FIRST_WEEK, week) / 7).map((kind) => toBounty(kind, week, 'weekly', inWeek(log, today), claimed)),
  ];
}

function toBounty(kind: Kind, start: Day, period: Bounty['period'], log: LogEntry[], claimed: string[]): Bounty {
  const { key, text, goals, unit, takes, count } = kind;
  const idOf = (index: number) => `${period} ${start} ${key} ${index + 1}`;
  const open = goals.findIndex((_, index) => !claimed.includes(idOf(index)));
  // Once every tier is claimed, the last one stays on the board.
  const index = open < 0 ? goals.length - 1 : open;
  const goal = goals[index];
  const { sessions, minutes } = takes(goal);
  return {
    id: idOf(index),
    text: text(unit ? `${goal} ${unit[goal === 1 ? 0 : 1]}` : formatMinutes(goal)),
    goal,
    tier: index + 1,
    reward: Math.max(LEAST_REWARD, Math.floor(sessions * sessionWorth(minutes) * TIER_BONUS[index])),
    period,
    progress: Math.min(goal, count(log)),
  };
}

/** Any Monday. The first two of each list are on the board in this week. */
const FIRST_WEEK = '2026-01-05';

function pickTwo(kinds: Kind[], turn: number): Kind[] {
  const first = (((2 * turn) % kinds.length) + kinds.length) % kinds.length;
  return [kinds[first], kinds[first + 1]];
}
