// Puts new work on the mission board, from the player or from the school calendar.

import { type CalendarEvent, guessMinutes } from '../study/calendar.ts';
import { addDays, dayOf } from '../study/dates.ts';
import { suggestOrder, type Task } from '../study/navigator.ts';
import type { Save } from './save.ts';

/** How far ahead calendar work is added, so the route isn't a whole semester long. */
const DAYS_AHEAD = 30;
/** Classes repeat a lot, so only the next few other events are kept. */
const MOST_OTHERS = 10;

/** Adds new work from the calendar, and moves tasks whose date or name changed at school. */
export function readCalendar(save: Save, url: string, events: CalendarEvent[], now: number): Save {
  const today = dayOf(now);
  const byId = new Map(events.map((event) => [event.id, event]));
  const tasks = save.tasks.map((task) => {
    const event = task.event && byId.get(task.event);
    return event ? { ...task, title: event.title, due: event.due, dueTime: event.dueTime } : task;
  });
  const known = new Set([...save.dismissed, ...tasks.map(({ event }) => event)]);
  const coming = events
    .filter(({ id, due }) => !known.has(id) && due >= today && due <= addDays(today, DAYS_AHEAD))
    .sort((a, b) => a.due.localeCompare(b.due));
  const others = coming.filter(({ isDue }) => !isDue).slice(0, MOST_OTHERS);
  const calendar = { url, syncedAt: now, others };
  return addEvents({ ...save, tasks, calendar }, coming.filter(({ isDue }) => isDue), now);
}

export function addEvents(save: Save, events: CalendarEvent[], now: number): Save {
  let { tasks } = save;
  for (const { id, title, course, due, dueTime } of events) {
    const minutes = guessMinutes(title);
    const task: Task = { id: `event ${id}`, title, subject: course, due, dueTime, minutes, studied: 0, done: false, event: id };
    tasks = placeTask(tasks, task, now);
  }
  const added = events.map(({ id }) => id);
  const courses = events.flatMap(({ course }) => course ?? []);
  return {
    ...save,
    tasks,
    subjects: [...new Set([...save.subjects, ...courses])],
    calendar: save.calendar && {
      ...save.calendar,
      others: save.calendar.others.filter(({ id }) => !added.includes(id)),
    },
  };
}

/** Slots a new task in where the navigator would put it, without moving the others. */
export function placeTask(tasks: Task[], task: Task, now: number): Task[] {
  const before = tasks.findIndex((other) => suggestOrder([other, task], now)[0] === task);
  if (before < 0) return [...tasks, task];
  return [...tasks.slice(0, before), task, ...tasks.slice(before)];
}
