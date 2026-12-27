// Draws one picture of the installer at a time. draw.ts asks for them.

import { DOOR as DOOR_ART } from '../../src/art/logo.ts';
import { bootFrame, LETTERS_MS } from '../../src/features/boot/bootFrames.ts';
import { jaggedOutline } from '../../src/ui/jagged.ts';
import { colors } from '../../src/ui/theme.ts';
import { BAR, BUTTON, CLOSE, DOOR, HEIGHT, LETTER_FRAMES, LETTERS, type Screen, SCREENS, TEXT, WIDTH } from './layout.ts';

type Context = CanvasRenderingContext2D;

function picture(width: number, height: number, paint: (context: Context) => void) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const context = canvas.getContext('2d')!;
  context.textBaseline = 'top';
  paint(context);
  return { width, height, pixels: context.getImageData(0, 0, width, height).data };
}

/** Text art, one character at a time, because its font has another width on every computer. */
function textArt(context: Context, rows: string[], box: { x: number; y: number; width: number; height: number }, colorOf: (character: string) => string) {
  const wide = box.width / Math.max(...rows.map((row) => row.length));
  const high = box.height / rows.length;
  context.font = `bold ${Math.min(high, wide / 0.58)}px Consolas, monospace`;
  context.textAlign = 'center';
  rows.forEach((row, y) =>
    [...row].forEach((character, x) => {
      context.fillStyle = colorOf(character);
      context.fillText(character, box.x + (x + 0.5) * wide, box.y + y * high);
    }),
  );
  context.textAlign = 'left';
}

/** The falling code behind everything, standing still. */
function rain(context: Context) {
  context.font = '12px Consolas, monospace';
  context.fillStyle = colors.heading;
  for (let x = 14; x < WIDTH; x += 14) {
    if (Math.random() > 0.42) continue;
    const length = 6 + Math.floor(Math.random() * 14);
    const top = Math.random() * (HEIGHT + 120) - 120;
    for (let row = 0; row < length; row++) {
      context.globalAlpha = 0.2 * ((row + 1) / length);
      context.fillText(Math.random() < 0.5 ? '0' : '1', x, top + row * 14);
    }
  }
  context.globalAlpha = 1;
}

function drawScreen([name, outline, version]: [keyof typeof SCREENS, string, string]) {
  const { title, text, busy }: Screen = SCREENS[name];
  return picture(WIDTH, HEIGHT, (context) => {
    context.fillStyle = colors.background;
    context.fillRect(0, 0, WIDTH, HEIGHT);
    rain(context);
    // Dimmer where there is something to read.
    context.fillStyle = `${colors.background}cc`;
    context.fillRect(TEXT.x - 10, 40, WIDTH - TEXT.x, HEIGHT - 60);

    const door = DOOR_ART.frames[0].split('\n').filter((row) => row.trim());
    const columns = Math.max(...door.map((row) => row.length));
    textArt(context, door.map((row) => row.padEnd(columns)), DOOR, (character) => (character === ':' ? colors.accent : colors.heading));
    textArt(context, bootFrame(LETTERS_MS, Math.random).rows, LETTERS, () => colors.heading);

    context.fillStyle = colors.muted;
    context.font = '13px Heading';
    context.fillText(`ZINCINTIC TIMER  /  VERSION ${version}`, 28, 23);
    context.fillStyle = colors.accent;
    context.font = '22px Heading';
    context.fillText(title, TEXT.x, TEXT.y);
    context.fillStyle = colors.text;
    context.font = '15px Body';
    text.forEach((line, index) => context.fillText(line, TEXT.x, TEXT.y + 34 + index * 21));

    if (busy) {
      context.strokeStyle = colors.line;
      context.lineWidth = 1.5;
      context.strokeRect(BAR.x - 3, BAR.y - 3, BAR.width + 6, BAR.height + 6);
    }
    const edge = new Path2D(outline);
    context.strokeStyle = colors.heading;
    // Half of it falls outside of the window.
    context.lineWidth = 5;
    context.stroke(edge);
  });
}

function drawButton([label, lit]: [string, boolean]) {
  return picture(BUTTON.width, BUTTON.height, (context) => {
    context.fillStyle = colors.background;
    context.fillRect(0, 0, BUTTON.width, BUTTON.height);
    const shape = (jag: number) => new Path2D(jaggedOutline(BUTTON.width, BUTTON.height, jag, Math.random));
    if (lit) {
      context.strokeStyle = `${colors.heading}99`;
      context.translate(3, 0);
      context.stroke(shape(5));
      context.translate(-3, 0);
    }
    const outline = shape(lit ? 5 : 2);
    context.fillStyle = lit ? '#39440f' : colors.accentFill;
    context.fill(outline);
    context.strokeStyle = colors.accent;
    context.lineWidth = 1.5;
    context.stroke(outline);
    context.fillStyle = colors.accent;
    context.font = '17px Heading';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(label, BUTTON.width / 2, BUTTON.height / 2 + 1);
  });
}

/** All frames below each other. The installer moves the picture up and down behind a window of one frame. */
function drawLetters() {
  return picture(LETTERS.width, LETTERS.height * LETTER_FRAMES, (context) => {
    context.fillStyle = colors.background;
    context.fillRect(0, 0, LETTERS.width, LETTERS.height * LETTER_FRAMES);
    for (let index = 0; index < LETTER_FRAMES; index++) {
      const glitching = index >= LETTER_FRAMES / 2;
      const { rows } = bootFrame(glitching ? LETTERS_MS + 60 : LETTERS_MS, Math.random);
      const box = { ...LETTERS, x: 0, y: index * LETTERS.height };
      if (glitching) textArt(context, rows, { ...box, x: 5 }, () => `${colors.accent}99`);
      textArt(context, rows, box, () => colors.heading);
    }
  });
}

function drawClose(lit: boolean) {
  return picture(CLOSE.width, CLOSE.height, (context) => {
    context.fillStyle = colors.background;
    context.fillRect(0, 0, CLOSE.width, CLOSE.height);
    context.strokeStyle = lit ? colors.danger : colors.muted;
    context.lineWidth = 2;
    context.stroke(new Path2D(`M7 7L${CLOSE.width - 7} ${CLOSE.height - 7}M${CLOSE.width - 7} 7L7 ${CLOSE.height - 7}`));
  });
}

Object.assign(window, { drawScreen, drawButton, drawLetters, drawClose });
