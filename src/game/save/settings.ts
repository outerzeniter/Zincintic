// How the game looks and sounds, chosen by the player.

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
};

export const DEFAULT_SETTINGS: Settings = {
  showPropAreas: true,
  showTileHints: true,
  sounds: 'medium',
  music: 'medium',
};
