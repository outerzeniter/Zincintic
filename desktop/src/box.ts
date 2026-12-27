// What the box in the corner shows, and its glitching outline.

import { formatClock } from '../../src/game/study/duration.ts';
import { showCode, type Shown, shownAt } from '../../src/game/study/computerLink.ts';
import { jaggedOutline } from '../../src/ui/shared/jagged.ts';
import { colors } from '../../src/ui/shared/theme.ts';
import type { Bridge } from './preload.ts';
import type { View } from './view.ts';

declare global {
  interface Window {
    zincintic: Bridge;
  }
}

/** `clock` shows the time left. The rest is in words. */
const LOOKS: Record<Shown['state'], { label: string; clock?: boolean; words?: string; color: string }> = {
  studying: { label: 'Charging the door', clock: true, color: colors.accent },
  paused: { label: 'Paused', clock: true, color: colors.muted },
  break: { label: 'Break', clock: true, color: colors.heading },
  breakOver: { label: 'Time to go on', words: 'Break over', color: colors.danger },
  charged: { label: 'Go in on your phone', words: 'Door charged', color: colors.heading },
  idle: { label: 'Start one on your phone', words: 'No session', color: colors.muted },
  off: { label: '', color: colors.line },
};

const find = (id: string) => document.getElementById(id)!;
const [label, time, note, bar, filled] = ['label', 'time', 'note', 'bar', 'filled'].map(find);
const set = (element: HTMLElement, text: string) => {
  if (element.textContent !== text) element.textContent = text;
};

for (const [name, color] of Object.entries(colors)) document.documentElement.style.setProperty(`--${name}`, color);

let view: View | null = null;

function draw() {
  if (!view) return;
  const { code, connected, heard } = view;
  const shown = heard && shownAt(heard.message, heard.since, Date.now());
  const pairing = view.showCode || !shown || shown.state === 'off';
  const look = pairing ? null : LOOKS[shown.state];
  const offline = connected ? '' : 'No connection. Trying again.';

  set(label, look ? look.label : 'Your code');
  set(time, look ? (look.words ?? formatClock(shown!.left)) : showCode(code));
  time.className = look ? (look.words ? 'words' : '') : 'code';
  set(note, offline || (look ? '' : 'Type it in on your phone, in Settings'));
  const total = look?.clock ? shown!.total : 0;
  bar.hidden = total === 0;
  if (total > 0) filled.style.width = `${Math.min(100, 100 * (1 - shown!.left / total))}%`;
  document.documentElement.style.setProperty('--edge', look ? look.color : colors.accent);
}

window.zincintic.onView((next) => {
  view = next;
  draw();
});
setInterval(draw, 200);
addEventListener('contextmenu', () => window.zincintic.openMenu());

// The same outline as every box in the game: still for a while, then a short glitch.
const CALM_JAG = 2;
const GLITCH_JAG = 5;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const outline = find('outline');
const ghost = find('ghost');

function glitch(framesLeft: number) {
  const { clientWidth: width, clientHeight: height } = document.documentElement;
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
