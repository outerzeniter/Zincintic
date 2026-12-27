// What the tests of the save share.

import type { Save } from '../../src/game/save/save.ts';
import { type Action, update } from '../../src/game/save/update.ts';

export const MINUTE = 60_000;
export const NOW = new Date(2026, 11, 26, 10).getTime();
export const TODAY = '2026-12-26';

export const run = (save: Save, ...actions: Action[]) => actions.reduce(update, save);
export const study = (minutes: number, now = NOW, pulses = 1): Action[] => [
  { type: 'startSession', now, minutes, pulses },
  { type: 'checkTimer', now: now + minutes * MINUTE },
];
export const REWARD = { parts: 10, materials: { wire: 1 }, items: [], creature: null };
export const win: Action = { type: 'winFight', reward: REWARD };
export const leave: Action = { type: 'leaveRoom' };
