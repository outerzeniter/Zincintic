import { type Day, daysBetween } from './dates.ts';

/** Something to study for, such as an essay or a test. */
export type Task = {
  id: string;
  title: string;
  subject: string | null;
  due: Day;
  /** How long the player thinks it will take, and how much is done. */
  minutes: number;
  studied: number;
  done: boolean;
  /** The id of the calendar event it came from. */
  event?: string;
};

export const remainingMinutes = (task: Task) => Math.max(0, task.minutes - task.studied);

/** Minutes a day needed to finish in time. Overdue and due-today work counts as one day. */
export function dailyPace(task: Task, today: Day): number {
  return remainingMinutes(task) / Math.max(1, daysBetween(today, task.due));
}

/** Overdue work first, then whatever needs the most time per day to be ready. */
export function suggestOrder(tasks: Task[], today: Day): Task[] {
  const late = (task: Task) => (daysBetween(today, task.due) < 0 ? 0 : 1);
  return [...tasks].sort(
    (a, b) =>
      late(a) - late(b) ||
      dailyPace(b, today) - dailyPace(a, today) ||
      a.due.localeCompare(b.due),
  );
}

export function whyNow(task: Task, today: Day): string {
  const days = daysBetween(today, task.due);
  if (days < 0) return `Overdue by ${days === -1 ? '1 day' : `${-days} days`}`;
  if (remainingMinutes(task) === 0) return 'Planned time finished';
  if (days <= 1) return `${remainingMinutes(task)} min left`;
  return `${remainingMinutes(task)} min left, about ${Math.ceil(dailyPace(task, today))} a day`;
}
