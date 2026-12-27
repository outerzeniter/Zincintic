import type { CircuitId } from '../../src/game/world/circuits.ts';
import type { Heard } from './relay.ts';

/** What is remembered between starts, next to the code. */
export type Settings = {
  /** auto: the Circuit that is being explored on the phone. */
  theme: 'auto' | CircuitId;
  /** small: only the time and three buttons. */
  size: 'normal' | 'small';
  /** An unlocked box can be dragged. */
  locked: boolean;
  /** Where the bottom right corner of the box was dragged to. Null for the corner of the screen. */
  corner: { x: number; y: number } | null;
};

export const DEFAULT_SETTINGS: Settings = { theme: 'auto', size: 'normal', locked: true, corner: null };

/** What the main process tells the box. */
export type View = {
  code: string;
  showCode: boolean;
  connected: boolean;
  heard: Heard | null;
  settings: Settings;
  settingsOpen: boolean;
};
