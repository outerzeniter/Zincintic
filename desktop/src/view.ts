import type { Heard } from './relay.ts';

/** What the main process tells the box. */
export type View = { code: string; showCode: boolean; connected: boolean; heard: Heard | null };
