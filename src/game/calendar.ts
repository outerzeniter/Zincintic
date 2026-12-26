// Reads the calendar link that Brightspace (and most other school systems) can share. The format
// is iCalendar, https://datatracker.ietf.org/doc/html/rfc5545.

import { type Day, dayOf, type Time, timeOf } from './dates.ts';
import { dueAt } from './navigator.ts';

export type CalendarEvent = {
  id: string;
  title: string;
  course: string | null;
  due: Day;
  /** Left out for events that last all day. */
  dueTime?: Time;
  /** Whether it is something to hand in, instead of a class or a meeting. */
  isDue: boolean;
};

/** A calendar address that can be fetched, or null if the text isn't one. */
export function calendarUrl(text: string): string | null {
  const url = text.trim().replace(/^webcal:/i, 'https:');
  return /^https:\/\/[^\s/]+\.[^\s]+$/i.test(url) ? url : null;
}

/** Brightspace adds what a date means to the end of its title. */
const DUE = /\s*-\s*Due$/i;
const CLOSES = /\s*-\s*(Availability Ends|Ends)$/i;
const OPENS = /\s*-\s*(Available|Availability Starts|Starts)$/i;

/** Every event in the calendar text, or null if the text isn't a calendar. */
export function readCalendar(text: string): CalendarEvent[] | null {
  if (!text.trimStart().startsWith('BEGIN:VCALENDAR')) return null;
  // Long lines are split over several, where each next one starts with a space.
  const lines = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/);

  const events: CalendarEvent[] = [];
  let fields: Map<string, Field> | null = null;
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') fields = new Map();
    else if (line === 'END:VEVENT') {
      const event = fields && toEvent(fields);
      if (event) events.push(event);
      fields = null;
    } else if (fields) {
      const field = readField(line);
      // An alarm inside the event can repeat a name, so the first one counts.
      if (field && !fields.has(field.name)) fields.set(field.name, field);
    }
  }
  return withoutRepeats(events);
}

type Field = { name: string; value: string };

function readField(line: string): Field | null {
  // Such as DTSTART;TZID=America/New_York:20270115T235900. Quoted parameters may hold a colon.
  const match = /^([\w-]+)((?:;[^=]+=(?:"[^"]*"|[^:;]*))*):(.*)$/.exec(line);
  return match && { name: match[1].toUpperCase(), value: match[3] };
}

const plain = (value: string) =>
  value
    .replace(/\\n/gi, ' ')
    .replace(/\\([,;\\])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

function toEvent(fields: Map<string, Field>): CalendarEvent | null {
  const summary = plain(fields.get('SUMMARY')?.value ?? '');
  const start = readStart(fields.get('DTSTART')?.value ?? '');
  if (!summary || !start || OPENS.test(summary)) return null;

  const isDue = DUE.test(summary) || CLOSES.test(summary);
  const course = plain(fields.get('LOCATION')?.value ?? '') || null;
  const title = summary.replace(DUE, '').replace(CLOSES, '');
  return {
    id: fields.get('UID')?.value || `${summary} ${start.due}`,
    title,
    course,
    ...start,
    isDue,
  };
}

/** The day and time in the phone's time zone. Times ending in Z are in UTC. */
function readStart(value: string): Pick<CalendarEvent, 'due' | 'dueTime'> | null {
  const match = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z?))?$/.exec(value.trim());
  if (!match) return null;
  const [year, month, day, hour, minute, second] = match.slice(1, 7).map((part) => Number(part ?? 0));
  if (match[7]) {
    const moment = Date.UTC(year, month - 1, day, hour, minute, second);
    return { due: dayOf(moment), dueTime: timeOf(moment) };
  }
  const due = `${match[1]}-${match[2]}-${match[3]}`;
  return match[4] ? { due, dueTime: `${match[4]}:${match[5]}` } : { due };
}

/** One entry for each piece of work: it can have both a due date and a day it closes. */
function withoutRepeats(events: CalendarEvent[]): CalendarEvent[] {
  const kept = new Map<string, CalendarEvent>();
  for (const event of events) {
    const key = event.isDue ? `${event.course} ${event.title}` : event.id;
    const other = kept.get(key);
    if (!other || dueAt(event) < dueAt(other)) kept.set(key, event);
  }
  return [...kept.values()];
}

/** A first guess at how long something takes. The player can change it. */
export function guessMinutes(title: string): number {
  if (/\b(final|midterm|exam|project|paper|essay)\b/i.test(title)) return 180;
  if (/\b(test|quiz|lab|report)\b/i.test(title)) return 90;
  if (/\b(discussion|reply|survey|reading|post)\b/i.test(title)) return 30;
  return 60;
}
