// What the box in the corner shows, and its glitching outline.

import { formatClock } from '../../src/game/study/duration.ts';
import { showCode, type Shown, shownAt } from '../../src/game/study/computerLink.ts';
import { jaggedOutline } from '../../src/ui/shared/jagged.ts';
import type { Bridge } from './preload.ts';
import { colorsOf, THEMES } from './themes.ts';
import type { Settings, View } from './view.ts';

declare global {
  interface Window {
    zincintic: Bridge;
  }
}

/** `clock` shows the time left. The rest is in words. */
type Look = { label: string; clock?: boolean; words?: string; color: keyof ReturnType<typeof colorsOf> };
const LOOKS: Record<Shown['state'], Look> = {
  studying: { label: 'Charging the door', clock: true, color: 'accent' },
  paused: { label: 'Paused', clock: true, color: 'muted' },
  break: { label: 'Break', clock: true, color: 'heading' },
  breakOver: { label: 'Time to go on', words: 'Break over', color: 'danger' },
  charged: { label: 'Go in on your phone', words: 'Door charged', color: 'heading' },
  idle: { label: 'Start one on your phone', words: 'No session', color: 'muted' },
  off: { label: '', color: 'line' },
};

const find = (id: string) => document.getElementById(id)!;
const [label, time, note, bar, filled] = ['label', 'time', 'note', 'bar', 'filled'].map(find);
const set = (element: HTMLElement, text: string) => {
  if (element.textContent !== text) element.textContent = text;
};

const page = document.documentElement;

/** Buttons where one is chosen. */
function choices<T extends string>(id: string, options: [T, string][], onChoose: (value: T) => void) {
  const buttons = options.map(([value, name]) => {
    const button = document.createElement('button');
    button.textContent = name;
    button.role = 'radio';
    button.addEventListener('click', () => onChoose(value));
    return { value, button };
  });
  find(id).append(...buttons.map(({ button }) => button));
  return (chosen: T) => {
    for (const { value, button } of buttons) button.ariaChecked = String(value === chosen);
  };
}

const { change, openSettings, close, openMenu, onView } = window.zincintic;
const markTheme = choices<Settings['theme']>(
  'themes',
  [['auto', 'Auto'], ...Object.entries(THEMES).map(([id, { name }]) => [id, name] as [keyof typeof THEMES, string])],
  (theme) => change({ theme }),
);
const markLock = choices<'lock' | 'unlock'>('locks', [['lock', 'Lock'], ['unlock', 'Unlock']], (id) =>
  change({ locked: id === 'lock' }),
);
find('corner').addEventListener('click', () => change({ corner: null }));
find('gear').addEventListener('click', () => openSettings(!view?.settingsOpen));
find('close').addEventListener('click', close);

let view: View | null = null;

function draw() {
  if (!view) return;
  const { code, connected, heard, settings, settingsOpen } = view;
  const { locked, theme } = settings;
  const themed = theme === 'auto' ? (heard?.message.circuit ?? 'starter') : theme;
  for (const [name, color] of Object.entries(colorsOf(themed))) page.style.setProperty(`--${name}`, color);
  markTheme(theme);
  markLock(locked ? 'lock' : 'unlock');
  find('settings').hidden = !settingsOpen;
  find('timer').hidden = settingsOpen;
  find('corner').hidden = !settings.corner;
  find('gear').ariaExpanded = String(settingsOpen);
  page.classList.toggle('unlocked', !locked);

  const shown = heard && shownAt(heard.message, heard.since, Date.now());
  const pairing = view.showCode || !shown || shown.state === 'off';
  const look = pairing ? null : LOOKS[shown.state];
  const offline = connected ? '' : 'No connection. Trying again.';

  set(label, look ? look.label : 'Your code for the Zincintic app');
  set(time, look ? (look.words ?? formatClock(shown!.left)) : showCode(code));
  time.className = look ? (look.words ? 'words' : '') : 'code';
  set(note, offline || (look ? (locked ? '' : 'Drag to move') : 'On your phone: in Zincintic Settings'));
  const total = look?.clock ? shown!.total : 0;
  bar.hidden = total === 0;
  if (total > 0) filled.style.width = `${Math.min(100, 100 * (1 - shown!.left / total))}%`;
  page.style.setProperty('--edge', `var(--${look ? look.color : 'accent'})`);
}

onView((next) => {
  view = next;
  draw();
});
setInterval(draw, 200);
addEventListener('contextmenu', openMenu);

// The same outline as every box in the game: still for a while, then a short glitch.
const CALM_JAG = 2;
const GLITCH_JAG = 5;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const outline = find('outline');
const ghost = find('ghost');

function glitch(framesLeft: number) {
  const { clientWidth: width, clientHeight: height } = page;
  const path = (jag: number) => jaggedOutline(width, height, jag, Math.random);
  const calm = framesLeft === 0;
  outline.setAttribute('d', path(calm ? CALM_JAG : GLITCH_JAG));
  ghost.setAttribute('d', calm ? '' : path(GLITCH_JAG));
  ghost.setAttribute('transform', `translate(${Math.random() < 0.5 ? -3 : 3})`);
  if (still) return;
  if (calm) setTimeout(glitch, 700 + Math.random() * 1800, 5);
  else setTimeout(glitch, 70, framesLeft - 1);
}
glitch(0);
