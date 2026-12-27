/**
 * fixed: the timer decides, Pomodoro style.
 * flexible: longer sessions earn longer breaks.
 * own: no timer at all.
 */
export type BreakStyle = 'fixed' | 'flexible' | 'own';

export const BREAK_STYLES: { id: BreakStyle; name: string; text: string }[] = [
  { id: 'fixed', name: 'Fixed', text: 'You set the length, and the timer tells you when to stop.' },
  { id: 'flexible', name: 'Flexible', text: 'You get 1 minute for every 5 you studied.' },
  { id: 'own', name: 'Your own', text: 'No timer. Go back when you are ready.' },
];

/** The longest fixed break, in minutes. */
export const LONGEST_BREAK = 60;

/** Break length in minutes, or null when there is no timer. */
export function breakMinutes(style: BreakStyle, fixed: number, studied: number): number | null {
  if (style === 'own') return null;
  return style === 'fixed' ? fixed : Math.max(3, Math.round(studied / 5));
}
