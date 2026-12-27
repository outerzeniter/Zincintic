// Draws the pictures of the installer into resources/drawn, with the same outlines and letters as the game.
// NSIS, which makes the installer, can only show plain pictures. Run by build.mjs.

import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { app, BrowserWindow } from 'electron';

import game from '../../app.json';
import { jaggedOutline } from '../../src/ui/jagged.ts';
import { bitmap } from './bitmap.ts';
import { BAR, BUTTON, CLOSE, HEIGHT, LETTER_FRAMES, LETTERS, type Screen, SCREENS, WIDTH } from './layout.ts';

const OUT = join(__dirname, '..', 'resources', 'drawn');

/** Always the same numbers, so a new build doesn't look different for no reason. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}
const outline = jaggedOutline(WIDTH, HEIGHT, 4, seeded(21));

/** NSIS cuts its window into this shape. */
function windowShape() {
  const points = outline.slice(1, -1).split('L').map((point) => point.split(' ').map((side) => Math.round(Number(side))));
  const lines = points.map(([x, y], index) => `  System::Call '*$2(i ${x}, i ${y})'\n  IntPtrOp $2 $1 + ${8 * (index + 1)}`);
  return `; Made by installer/draw.ts.
!macro cutWindow
  System::Alloc ${8 * points.length}
  Pop $1
  StrCpy $2 $1
${lines.join('\n')}
  System::Call 'gdi32::CreatePolygonRgn(p r1, i ${points.length}, i 1) p .r3'
  System::Free $1
  System::Call 'user32::SetWindowRgn(p $HWNDPARENT, p r3, i 1)'
!macroend
`;
}

const defines = Object.entries({ WIDTH, HEIGHT, LETTER_FRAMES, ...sizes({ LETTERS, BUTTON, CLOSE, BAR }) });
function sizes(boxes: Record<string, { x: number; y: number; width: number; height: number }>) {
  return Object.fromEntries(
    Object.entries(boxes).flatMap(([name, box]) =>
      Object.entries(box).map(([side, size]) => [`${name}_${side.toUpperCase()}`, size]),
    ),
  );
}

async function draw() {
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const window = new BrowserWindow({
    show: false,
    frame: false,
    width: WIDTH,
    height: HEIGHT,
    useContentSize: true,
    webPreferences: { offscreen: { deviceScaleFactor: 1 } },
  });
  await window.loadFile(join(__dirname, 'screens.html'));
  const run = <T>(code: string): Promise<T> => window.webContents.executeJavaScript(code);
  const save = async (name: string, code: string) => {
    const { width, height, pixels } = await run<{ width: number; height: number; pixels: Uint8Array }>(code);
    writeFileSync(join(OUT, `${name}.bmp`), bitmap(width, height, pixels));
  };
  await run('document.fonts.ready.then(() => 0)');
  for (const [name, { button }] of Object.entries<Screen>(SCREENS)) {
    await save(name, `drawScreen(${JSON.stringify([name, outline, game.expo.version])})`);
    if (!button) continue;
    await save(`${name}-button`, `drawButton(${JSON.stringify([button, false])})`);
    await save(`${name}-button-on`, `drawButton(${JSON.stringify([button, true])})`);
  }
  await save('letters', 'drawLetters()');
  await save('close', 'drawClose(false)');
  await save('close-on', 'drawClose(true)');
  writeFileSync(join(OUT, 'window.nsh'), windowShape() + defines.map(([name, size]) => `!define ${name} ${size}\n`).join(''));
}

app.disableHardwareAcceleration();
app.whenReady().then(draw).then(
  () => app.exit(0),
  (error) => {
    console.error(error);
    app.exit(1);
  },
);
