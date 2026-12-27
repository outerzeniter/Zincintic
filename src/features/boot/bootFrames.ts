// What the logo looks like at each moment while the game starts. Also used by the desktop app and its installer.

import { WORDMARK } from '../../art/logo.ts';

/** How long the letters take to appear, and how long the whole boot screen stays. */
export const LETTERS_MS = 1100;
export const BOOT_MS = 2600;
export const FRAME_MS = 60;

const SCRAMBLE = '<>/\\{}[]=+*:;#$&|~';
/** How many columns of scrambled characters run ahead of the finished letters. */
const EDGE = 7;
/** Glitches start at these times, and each lasts a few frames. */
const GLITCHES = [LETTERS_MS + 40, LETTERS_MS + 650, BOOT_MS - 180];
const GLITCH_MS = 170;

export const MASK = WORDMARK.replace(/^\n|\n$/g, '').split('\n');
export const COLUMNS = Math.max(...MASK.map((row) => row.length));

export type BootFrame = {
  /** Rows of text that are all equally long. */
  rows: string[];
  glitching: boolean;
  /** From 0 to 1. */
  loaded: number;
};

const pick = (characters: string, random: () => number) => characters[Math.floor(random() * characters.length)];

/** The finished letters, written in zeros and ones. */
export function wordmark(random: () => number): string[] {
  return MASK.map((row) => [...row.padEnd(COLUMNS)].map((dot) => (dot === '#' ? pick('01', random) : ' ')).join(''));
}

export function bootFrame(ms: number, random: () => number): BootFrame {
  const done = (ms / LETTERS_MS) * (COLUMNS + EDGE);
  const glitching = GLITCHES.some((from) => ms >= from && ms < from + GLITCH_MS);
  const rows = wordmark(random).map((row) => {
    const shown = [...row]
      .map((character, column) => {
        if (character === ' ' || column >= done) return ' ';
        return column > done - EDGE ? pick(SCRAMBLE, random) : character;
      })
      .join('');
    return glitching ? shift(shown, Math.floor(random() * 5) - 2) : shown;
  });
  return { rows, glitching, loaded: Math.min(1, ms / (BOOT_MS - 300)) };
}

/** Moves a row sideways without making it longer. */
function shift(row: string, by: number): string {
  if (by === 0) return row;
  return by > 0 ? (' '.repeat(by) + row).slice(0, row.length) : (row + ' '.repeat(-by)).slice(-by);
}
