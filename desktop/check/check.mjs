// Runs the real app and pretends to be the phone. Usage: node check/check.mjs [path of the built app]
// It uses a stand-in relay, and then the real one if CHECK_REAL_RELAY is set.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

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

const say = async (relay, code, state, left = 0, total = 0) => {
  const response = await fetch(`${relay}/zincintic-${code.replace('-', '')}`, {
    method: 'POST',
    body: JSON.stringify({ state, left, total }),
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
