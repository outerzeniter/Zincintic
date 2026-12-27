import { type Day, seedFrom } from '../study/dates.ts';

/** The dungeon changes a little each day, as a reason to come back tomorrow. */
export type DailyChange = {
  name: string;
  text: string;
  parts?: number;
  enemyHealth?: number;
  /** What the chance of finding items is multiplied by. */
  drops?: number;
  creatureAlways?: boolean;
  extraHealth?: number;
};

export const DAILY_CHANGES: DailyChange[] = [
  { name: 'Rich veins', text: 'Rooms hold 50% more parts today.', parts: 1.5 },
  { name: 'Rust', text: 'Enemies have 10% less health today.', enemyHealth: 0.9 },
  { name: 'Fresh supplies', text: 'Items are 50% easier to find today.', drops: 1.5 },
  { name: 'Wildlife', text: 'Every room has a creature to scan today.', creatureAlways: true },
  { name: 'Steady current', text: 'You have 5 extra health today.', extraHealth: 5 },
];

export function dailyChange(day: Day): DailyChange {
  return DAILY_CHANGES[seedFrom(`change ${day}`) % DAILY_CHANGES.length];
}
