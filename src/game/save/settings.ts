// How the game looks and sounds, chosen by the player.

import type { Time } from '../study/dates.ts';

export type Volume = 'off' | 'low' | 'medium' | 'high';

export const VOLUMES: { id: Volume; name: string }[] = [
  { id: 'off', name: 'Off' },
  { id: 'low', name: 'Low' },
  { id: 'medium', name: 'Medium' },
  { id: 'high', name: 'High' },
];

export type Settings = {
  /** Colors the floor that a special prop reaches. */
  showPropAreas: boolean;
  /** Marks where you can step and what gets hit next. */
  showTileHints: boolean;
  sounds: Volume;
  music: Volume;
  /** The due times a player can pick with one tap, next to the end of the day. */
  dueTimes: Time[];
  /** The code of the desktop app that shows the timer. */
  computer: string | null;
};

export const DEFAULT_SETTINGS: Settings = {
  showPropAreas: true,
  showTileHints: true,
  sounds: 'medium',
  music: 'medium',
  dueTimes: ['08:00', '12:00', '17:00'],
  computer: null,
};
