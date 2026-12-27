// Runs the real app and pretends to be the phone. Usage: node check/check.mjs [path of the built app]
// It uses a stand-in relay, and then the real one if CHECK_REAL_RELAY is set.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

import { _electron as electron } from 'playwright-core';

import { startRelay } from './relay.mjs';

const [builtApp] = process.argv.slice(2);
const pass = (text) => console.log(`PASS ${text}`);
const profile = () => mkdtemp(join(tmpdir(), 'zincintic-'));
await mkdir('screenshots', { recursive: true });

async function open(relay, userData) {
  const args = [`--user-data-dir=${userData}`, ...(process.platform === 'linux' ? ['--no-sandbox'] : [])];
  const app = await electron.launch({
    executablePath: builtApp,
    args: builtApp ? args : ['.', ...args],
    env: { ...process.env, ZINCINTIC_RELAY: relay },
  });
  const page = await app.firstWindow();
  const text = (id) => page.locator(`#${id}`).textContent();
  const until = async (id, wanted, ms = 15_000) => {
    const end = Date.now() + ms;
    while (!wanted.test(await text(id))) {
      assert.ok(Date.now() < end, `#${id} says "${await text(id)}" instead of ${wanted}`);
      await page.waitForTimeout(50);
    }
  };
  await until('time', /./);
  return { app, page, text, until };
}

/** Drags the box with the real mouse of a Windows computer. */
async function dragBox(right, down) {
  const from = await app.evaluate(({ BrowserWindow, screen }) => {
    const { x, y, width } = BrowserWindow.getAllWindows()[0].getBounds();
    return screen.dipToScreenPoint({ x: x + width / 2, y: y + 60 });
  });
  const steps = Array.from({ length: 10 }, (_, i) => [from.x + (right * (i + 1)) / 10, from.y + (down * (i + 1)) / 10]);
  const go = ([x, y]) => `[M]::SetCursorPos(${Math.round(x)}, ${Math.round(y)}); Start-Sleep -Milliseconds 60;`;
  const script = `Add-Type 'using System; using System.Runtime.InteropServices; public class M {
    [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
    [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint x, uint y, uint d, UIntPtr e); }';
    ${go([from.x, from.y])} [M]::mouse_event(2, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 200;
    ${steps.map(go).join('\n')} [M]::mouse_event(4, 0, 0, 0, [UIntPtr]::Zero)`;
  await promisify(execFile)('powershell', ['-NoProfile', '-Command', script]);
  await page.waitForTimeout(500);
}

const say = async (relay, code, state, left = 0, total = 0, circuit = 'starter') => {
  const response = await fetch(`${relay}/zincintic-${code.replace('-', '')}`, {
    method: 'POST',
    body: JSON.stringify({ state, left, total, circuit }),
  });
  assert.ok(response.ok, `the relay answered ${response.status}`);
};
const seconds = (clock) => clock.split(':').reduce((sum, part) => sum * 60 + Number(part), 0);
const CODE = /^[2-9A-Z]{4}-[2-9A-Z]{4}$/;

let server = await startRelay();
const { port } = server.address();
const relay = `http://127.0.0.1:${port}`;
const userData = await profile();
let { app, page, text, until } = await open(relay, userData);
const shot = async (name, tries = 10) => {
  try {
    await page.screenshot({ path: `screenshots/${name}.png`, omitBackground: true });
  } catch (error) {
    // It can't be done until the window has been drawn.
    if (tries === 0) throw error;
    await page.waitForTimeout(300);
    await shot(name, tries - 1);
  }
};

await until('time', CODE);
const code = await text('time');
await until('note', /Settings/);
await shot('1-code');
pass('it shows a code');

const place = await app.evaluate(({ BrowserWindow, screen }) => {
  const [box] = BrowserWindow.getAllWindows();
  return { bounds: box.getBounds(), area: screen.getPrimaryDisplay().workArea, onTop: box.isAlwaysOnTop(), visible: box.isVisible() };
});
const { bounds, area } = place;
assert.deepEqual([area.x + area.width - bounds.x - bounds.width, area.y + area.height - bounds.y - bounds.height], [10, 10]);
assert.ok(place.onTop && place.visible);
pass('the box is in the bottom right corner, above other windows');

await say(relay, code, 'studying', 5000, 6000);
await until('time', /^1:23:/);
const sent = Date.now();
const first = seconds(await text('time'));
await shot('2-studying');
await page.waitForTimeout(3000);
const passed = Math.round((Date.now() - sent) / 1000);
assert.ok(Math.abs(first - seconds(await text('time')) - passed) <= 1);
assert.equal(await text('label'), 'Charging the door');
pass('it counts down with the phone');

await say(relay, code, 'paused', 754, 1500);
await until('time', /^12:34$/);
await page.waitForTimeout(1500);
assert.equal(await text('time'), '12:34');
await shot('3-paused');
pass('it stands still during a pause');

await say(relay, code, 'studying', 2, 1500);
await until('time', /Door charged/);
await shot('4-charged');
await say(relay, code, 'break', 600);
await until('time', /^(10:00|9:5\d)$/);
await shot('5-break');
pass('it shows the end of a session and the break after it');

server.closeAllConnections();
await new Promise((resolve) => server.close(resolve));
await until('note', /No connection/);
assert.match(await text('time'), /^(10:00|9:\d\d)$/);
server = await startRelay(port);
await until('note', /^$/, 40_000);
await say(relay, code, 'studying', 1200, 1500);
await until('time', /^(20:00|19:5\d)$/);
pass('it goes on without internet, and connects again');

await app.close();
await new Promise((resolve) => setTimeout(resolve, 3000));
({ app, page, text, until } = await open(relay, userData));
await until('time', /^19:\d\d$/);
assert.ok(seconds(await text('time')) <= 1197, 'the time it was closed counts too');
pass('opened later, it still knows the code and the time');

await say(relay, code, 'off');
await until('time', CODE);
assert.equal(await text('time'), code);
await say(relay, code, 'nonsense');
await page.waitForTimeout(500);
assert.equal(await text('time'), code);
pass('it shows the code again when the phone disconnects');

const click = (name, role = 'button') => page.getByRole(role, { name, exact: true }).click();
const accent = () => page.evaluate(() => document.documentElement.style.getPropertyValue('--accent'));
const boundsNow = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].getBounds());
await say(relay, code, 'studying', 1500, 1500);
const looks = [];
for (const circuit of ['starter', 'coolant', 'garden', 'dark']) {
  await say(relay, code, 'studying', 1500, 1500, circuit);
  await page.waitForTimeout(400);
  looks.push(await accent());
  await shot(`6-theme-${circuit}`);
}
assert.equal(new Set(looks).size, 4);
const closed = await boundsNow();
await click('Settings');
await page.waitForTimeout(300);
await shot('7-settings');
const opened = await boundsNow();
assert.ok(opened.height > closed.height && opened.y + opened.height === closed.y + closed.height);
await click('Coolant', 'radio');
await page.waitForTimeout(300);
assert.equal(await accent(), looks[1]);
await say(relay, code, 'studying', 1500, 1500, 'garden');
await page.waitForTimeout(400);
assert.equal(await accent(), looks[1], 'a chosen theme stays');
await click('Auto', 'radio');
await page.waitForTimeout(300);
assert.equal(await accent(), looks[2]);
pass('the theme follows the Circuit, unless you choose one');

await click('Unlock', 'radio');
await click('Settings');
await page.waitForTimeout(500);
await shot('8-unlocked');
if (process.platform === 'win32') {
  await dragBox(-300, -200);
} else {
  // There is nothing here that can drag a window, so this does what dragging ends with.
  await app.evaluate(({ BrowserWindow }, { x, y }) => {
    const [box] = BrowserWindow.getAllWindows();
    box.setPosition(x, y);
    box.emit('moved');
  }, { x: closed.x - 300, y: closed.y - 200 });
}
await page.waitForTimeout(800);
const moved = await boundsNow();
// Windows skips the first bit of a drag.
assert.ok(Math.abs(closed.x - 300 - moved.x) < 40 && Math.abs(closed.y - 200 - moved.y) < 40, JSON.stringify({ closed, moved }));
await click('Settings');
await click('Lock', 'radio');
await click('Settings');
await page.waitForTimeout(300);
assert.deepEqual(await boundsNow(), moved);
if (process.platform === 'win32') {
  await dragBox(100, 100);
  assert.deepEqual(await boundsNow(), moved, 'a locked box stays');
}
await app.close();
({ app, page, text, until } = await open(relay, userData));
assert.deepEqual(await boundsNow(), moved);
await until('time', /^2[45]:/);
pass('unlocked, it can be dragged anywhere, and it stays there');
await click('Settings');
await click('Back to the corner');
await click('Settings');
await page.waitForTimeout(300);
assert.deepEqual(await boundsNow(), closed);
pass('it can go back to the corner');

await click('Settings');
await click('Small', 'radio');
await click('Settings');
await page.waitForTimeout(400);
const small = await boundsNow();
assert.ok(small.width < 180 && small.height < 85);
assert.deepEqual([small.x + small.width, small.y + small.height], [closed.x + closed.width, closed.y + closed.height]);
for (const [state, left, name] of [['studying', 5000, 'hours'], ['studying', 1500, 'minutes'], ['charged', 0, 'charged'], ['off', 0, 'code']]) {
  await say(relay, code, state, left, 6000, 'coolant');
  await page.waitForTimeout(400);
  await shot(`9-small-${name}`);
  // Nothing is cut off, and the buttons don't cover the time.
  const [time, lock] = await Promise.all(['time', 'lock'].map((id) => page.evaluate((each) => {
    const range = document.createRange();
    range.selectNodeContents(document.getElementById(each));
    const { left: from, right: to } = range.getBoundingClientRect();
    return { from, to };
  }, id)));
  assert.ok(time.from > 5 && time.to <= lock.from, JSON.stringify({ name, time, lock }));
}
await click('Unlock');
await page.waitForTimeout(300);
await shot('9-small-unlocked');
assert.equal(await page.getByRole('button', { name: 'Lock', exact: true }).count(), 1);
await click('Lock');
assert.equal(await page.getByRole('button').count(), 3);
await say(relay, code, 'studying', 1500, 1500);
await until('time', /^2[45]:/);
pass('the small box has the time and three buttons, and nothing overlaps');

const ended = app.waitForEvent('close');
await click('Disconnect and close');
await ended;
const last = await fetch(`${relay}/zincintic-${code.replace('-', '')}/json?poll=1&since=latest`);
assert.match(await last.text(), /closed/);
({ app, page, text, until } = await open(relay, userData));
await until('time', CODE);
assert.notEqual(await text('time'), code);
pass('the X disconnects and closes it, and the next start has a new code');
await app.close();
server.closeAllConnections();
server.close();

if (process.env.CHECK_REAL_RELAY) {
  const real = 'https://ntfy.sh';
  ({ app, page, text, until } = await open(real, await profile()));
  await until('note', /Settings/);
  const realCode = await text('time');
  await say(real, realCode, 'studying', 1500, 1500);
  await until('time', /^(25:00|24:5\d)$/);
  pass('it works through ntfy.sh');
  await say(real, realCode, 'off');
  await app.close();
}
