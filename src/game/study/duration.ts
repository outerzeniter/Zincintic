export const MIN_MINUTES = 5;
export const MAX_MINUTES = 300;
/** Study time is set in steps of this many minutes. */
export const MINUTE_STEP = 5;

/** The nearest study time that can be chosen. */
export function snapMinutes(minutes: number): number {
  const snapped = Math.round(minutes / MINUTE_STEP) * MINUTE_STEP;
  return Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, snapped));
}

export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours} h`, rest && `${rest} min`].filter(Boolean).join(' ');
}

/** Time left as hours, minutes and seconds, like 1:24:59. The last hour has no hours in front, like 24:59. */
export function formatClock(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const pad = (value: number) => String(value).padStart(2, '0');
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds % 60)}` : `${minutes}:${pad(seconds % 60)}`;
}
