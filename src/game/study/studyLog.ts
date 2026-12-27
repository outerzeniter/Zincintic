import type { CircuitId } from '../world/circuits.ts';
import { addDays, type Day, dayOf, daysBetween, weekOf } from './dates.ts';

/** One finished study session. */
export type LogEntry = {
  endedAt: number;
  minutes: number;
  subject: string | null;
  task: string | null;
  circuit: CircuitId;
  /** Counts from 0, like the circuit's list of rooms. */
  room: number;
  /** Names of the enemies beaten behind the door, once the fight is won. */
  beaten?: string[];
};

const sum = (entries: LogEntry[]) => entries.reduce((total, { minutes }) => total + minutes, 0);

export const onDay = (log: LogEntry[], day: Day) => log.filter((e) => dayOf(e.endedAt) === day);

export const inWeek = (log: LogEntry[], day: Day) =>
  log.filter((e) => weekOf(dayOf(e.endedAt)) === weekOf(day));

export const totalMinutes = sum;

/** Minutes for each day of the week that `day` is in, Monday first. */
export function weekMinutes(log: LogEntry[], day: Day): { day: Day; minutes: number }[] {
  const monday = weekOf(day);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i)).map((date) => ({
    day: date,
    minutes: sum(onDay(log, date)),
  }));
}

/** Minutes for every subject, least studied first, so the avoided one is on top. */
export function subjectMinutes(log: LogEntry[], subjects: string[]) {
  return subjects
    .map((subject) => ({ subject, minutes: sum(log.filter((e) => e.subject === subject)) }))
    .sort((a, b) => a.minutes - b.minutes);
}

export const REVISIT_AFTER_DAYS = 3;

/** Subjects studied before but not in the last few days, longest ago first. */
export function dueForReview(log: LogEntry[], today: Day): { subject: string; days: number }[] {
  const last = new Map<string, number>();
  for (const { subject, endedAt } of log) {
    if (subject) last.set(subject, Math.max(last.get(subject) ?? 0, endedAt));
  }
  return [...last]
    .map(([subject, endedAt]) => ({ subject, days: daysBetween(dayOf(endedAt), today) }))
    .filter(({ days }) => days >= REVISIT_AFTER_DAYS)
    .sort((a, b) => b.days - a.days);
}
