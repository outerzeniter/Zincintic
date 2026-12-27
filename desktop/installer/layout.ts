// What the installer says, and where everything is, in pixels.

export const WIDTH = 580;
export const HEIGHT = 340;

export const DOOR = { x: 26, y: 62, width: 190, height: 214 };
export const LETTERS = { x: 232, y: 58, width: 318, height: 56 };
export const TEXT = { x: 232, y: 146, width: 312 };
export const BUTTON = { x: 232, y: 252, width: 170, height: 46 };
export const BAR = { x: 235, y: 262, width: 306, height: 14 };
export const CLOSE = { x: 534, y: 16, width: 26, height: 26 };

/** How many different pictures the glitching letters have. The first half are calm. */
export const LETTER_FRAMES = 8;

export type Screen = { title: string; text: string[]; button?: string; busy?: boolean };

export const SCREENS = {
  welcome: {
    title: 'The timer for your computer',
    text: ['Shows the study timer of your phone in the', 'corner of your screen.', 'Installs for you alone, without a password.'],
    button: 'Install',
  },
  installing: { title: 'Powering up', text: ['This takes less than a minute.'], busy: true },
  done: {
    title: 'Power on',
    text: ['The timer opens in the bottom right corner', 'and shows a code. Type it into Settings', 'in Zincintic on your phone.'],
    button: 'Open the timer',
  },
  remove: {
    title: 'Remove the timer?',
    text: ['The game on your phone stays as it is.', 'You can install the timer again at any time.'],
    button: 'Remove',
  },
  removing: { title: 'Powering down', text: ['Removing the timer from this computer.'], busy: true },
  removed: { title: 'Power off', text: ['The timer is gone from this computer.'], button: 'Close' },
} satisfies Record<string, Screen>;
