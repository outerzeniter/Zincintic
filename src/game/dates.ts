/** Calendar days in the phone's own time zone, written like 2026-12-31. */
export type Day = string;

export function dayOf(time: number): Day {
  const date = new Date(time);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Noon avoids the hours that daylight saving time skips or repeats. */
function noon(day: Day): Date {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date, 12);
}

export function addDays(day: Day, days: number): Day {
  const date = noon(day);
  date.setDate(date.getDate() + days);
  return dayOf(date.getTime());
}

export function daysBetween(from: Day, to: Day): number {
  return Math.round((noon(to).getTime() - noon(from).getTime()) / 86_400_000);
}

/** The Monday of the day's week. */
export function weekOf(day: Day): Day {
  return addDays(day, -((noon(day).getDay() + 6) % 7));
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const weekdayName = (day: Day) => WEEKDAYS[noon(day).getDay()];

export function dayName(day: Day, today: Day): string {
  const away = daysBetween(today, day);
  if (away === 0) return 'today';
  if (away === 1) return 'tomorrow';
  if (away === -1) return 'yesterday';
  const date = noon(day);
  return `${WEEKDAYS[date.getDay()]}, ${MONTHS[date.getMonth()]} ${date.getDate()}`;
}

/** A number that is always the same for the same text. Used to pick things for a given day. */
export function seedFrom(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return hash >>> 0;
}

/** A time of day on a 24-hour clock, written like 17:30. */
export type Time = string;

export const END_OF_DAY: Time = '23:59';

export function timeOf(moment: number): Time {
  const date = new Date(moment);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** The moment in the phone's own time zone. */
export function momentOf(day: Day, time: Time): number {
  const [year, month, date] = day.split('-').map(Number);
  const [hours, minutes] = time.split(':').map(Number);
  return new Date(year, month - 1, date, hours, minutes).getTime();
}

/** Such as 5:30 PM. */
export function timeName(time: Time): string {
  const [hours, minutes] = time.split(':').map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`;
}

/** Reads typed hours and minutes on a 12-hour clock, or null if there is no such time. */
export function readTime(hours: string, minutes: string, half: 'AM' | 'PM'): Time | null {
  if (!/^\d{1,2}$/.test(hours) || !/^\d{1,2}$/.test(minutes)) return null;
  const hour = Number(hours);
  const minute = Number(minutes);
  if (hour < 1 || hour > 12 || minute > 59) return null;
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad((hour % 12) + (half === 'PM' ? 12 : 0))}:${pad(minute)}`;
}

/** The first day of the month that is this many months away. */
export function startOfMonth(day: Day, months = 0): Day {
  const [year, month] = day.split('-').map(Number);
  return dayOf(new Date(year, month - 1 + months, 1, 12).getTime());
}

/** Such as "January 2027". */
export function monthName(day: Day): string {
  const [year, month] = day.split('-').map(Number);
  return `${LONG_MONTHS[month - 1]} ${year}`;
}

const LONG_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October',
  'November', 'December',
];

/** The weeks of a month from Monday to Sunday. Days of other months are null. */
export function weeksOf(month: Day): (Day | null)[][] {
  const weeks: (Day | null)[][] = [];
  for (let monday = weekOf(month); monday < startOfMonth(month, 1); monday = addDays(monday, 7)) {
    weeks.push(
      Array.from({ length: 7 }, (_, index) => {
        const day = addDays(monday, index);
        return day.slice(0, 7) === month.slice(0, 7) ? day : null;
      }),
    );
  }
  return weeks;
}
