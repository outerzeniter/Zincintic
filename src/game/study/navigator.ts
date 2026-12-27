import { type Day, dayOf, daysBetween, END_OF_DAY, momentOf, type Time } from './dates.ts';
import { formatMinutes } from './duration.ts';

/** Something to study for, such as an essay or a test. */
export type Task = {
  id: string;
  title: string;
  subject: string | null;
  due: Day;
  /** Without one, it is due at the end of the day. */
  dueTime?: Time;
  /** How long the player thinks it will take, and how much is done. */
  minutes: number;
  studied: number;
  done: boolean;
  /** The id of the calendar event it came from. */
  event?: string;
};

export const remainingMinutes = (task: Task) => Math.max(0, task.minutes - task.studied);

export const dueAt = ({ due, dueTime = END_OF_DAY }: Pick<Task, 'due' | 'dueTime'>) => momentOf(due, dueTime);

/** Minutes a day needed to finish in time. Overdue and due-today work counts as one day. */
export function dailyPace(task: Task, today: Day): number {
  return remainingMinutes(task) / Math.max(1, daysBetween(today, task.due));
}

/** Overdue work first, then whatever needs the most time per day to be ready. */
export function suggestOrder(tasks: Task[], now: number): Task[] {
  const today = dayOf(now);
  const late = (task: Task) => (dueAt(task) < now ? 0 : 1);
  return [...tasks].sort(
    (a, b) =>
      late(a) - late(b) || dailyPace(b, today) - dailyPace(a, today) || dueAt(a) - dueAt(b),
  );
}

export function whyNow(task: Task, now: number): string {
  const today = dayOf(now);
  const days = daysBetween(today, task.due);
  if (days < 0) return `Overdue by ${days === -1 ? '1 day' : `${-days} days`}`;
  const minutesLeft = Math.floor((dueAt(task) - now) / 60_000);
  if (minutesLeft < 0) return 'Overdue since earlier today';
  if (remainingMinutes(task) === 0) return 'Planned time finished';
  const left = `${remainingMinutes(task)} min left`;
  if (days === 0) return `${left}, due in ${formatMinutes(minutesLeft) || 'less than a minute'}`;
  if (days === 1) return left;
  return `${left}, about ${Math.ceil(dailyPace(task, today))} a day`;
}
