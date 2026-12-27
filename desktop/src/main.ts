// The desktop app: a small box in the bottom right corner that shows the timer of the phone.

import { randomInt } from 'node:crypto';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { app, BrowserWindow, ipcMain, Menu, nativeImage, net, powerMonitor, screen, Tray } from 'electron';

import { channelOf, GOODBYE, newCode, readCode, RELAY, showCode } from '../../src/game/study/computerLink.ts';
import { listen } from './relay.ts';
import { DEFAULT_SETTINGS, type Settings, type View } from './view.ts';

const SIZES = { normal: { width: 280, height: 136 }, small: { width: 172, height: 72 } };
/** The small box when it only shows minutes and seconds. */
const NARROW = 134;
const SETTINGS_SIZE = { width: 280, height: 326 };
/** Space between the box and the edges of the screen. */
const MARGIN = 10;
/** How long closing waits for the relay. */
const GOODBYE_MS = 3000;
/** Another relay can be used for testing. */
const relay = process.env.ZINCINTIC_RELAY || RELAY;

let view: View;
let narrow = false;
let box: BrowserWindow;
let tray: Tray;
let link: ReturnType<typeof listen>;

const codeFile = () => join(app.getPath('userData'), 'code.txt');

function loadCode(): string {
  try {
    const stored = readCode(readFileSync(codeFile(), 'utf8'));
    if (stored) return stored;
  } catch {
    // There is none yet.
  }
  return makeCode();
}

function makeCode(): string {
  const code = newCode((below) => randomInt(below));
  writeFileSync(codeFile(), code);
  return code;
}

const settingsFile = () => join(app.getPath('userData'), 'settings.json');

function loadSettings(): Settings {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(readFileSync(settingsFile(), 'utf8')) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function changeSettings(changes: Partial<Settings>) {
  const settings = { ...view.settings, ...changes };
  writeFileSync(settingsFile(), JSON.stringify(settings));
  show({ settings });
  place();
}

/** Disconnects the phone and quits. The next start makes a new code. */
async function closeForGood() {
  box.hide();
  link.stop();
  rmSync(codeFile(), { force: true });
  const signal = AbortSignal.timeout(GOODBYE_MS);
  await net.fetch(`${relay}/${channelOf(view.code)}`, { method: 'POST', body: GOODBYE, signal }).catch(() => {});
  app.quit();
}

function show(changes: Partial<View>) {
  view = { ...view, ...changes };
  if (!box.isDestroyed()) box.webContents.send('view', view);
}

function connect(code: string) {
  link?.stop();
  show({ code, heard: null, connected: false, showCode: false });
  link = listen(relay, code, net.fetch as typeof fetch, {
    onHeard: (heard) => show({ heard, showCode: false }),
    onConnected: (connected) => show({ connected }),
  });
}

/** Puts the box where it belongs: where it was dragged to, or the corner of the main screen above the taskbar. */
function place() {
  const { corner, locked, size } = view.settings;
  const { workArea: area } = corner ? screen.getDisplayNearestPoint(corner) : screen.getPrimaryDisplay();
  const right = corner?.x ?? area.x + area.width - MARGIN;
  const bottom = corner?.y ?? area.y + area.height - MARGIN;
  const { width, height } = view.settingsOpen ? SETTINGS_SIZE : size === 'small' && narrow ? { ...SIZES.small, width: NARROW } : SIZES[size];
  // Never off the screen, even when a screen was unplugged or the settings need more room.
  const within = (value: number, from: number, to: number) => Math.round(Math.max(from, Math.min(value, to)));
  box.setBounds({
    width,
    height,
    x: within(right - width, area.x, area.x + area.width - width),
    y: within(bottom - height, area.y, area.y + area.height - height),
  });
  // While it is locked, clicking the box doesn't take the keyboard away from what you are typing in.
  // Windows only draws a box that is being dragged if it can.
  box.setFocusable(!locked);
  box.setSkipTaskbar(true);
}

function rememberPlace() {
  if (view.settings.locked) return;
  const { x, y, width, height } = box.getBounds();
  changeSettings({ corner: { x: x + width, y: y + height } });
}

const menu = () =>
  Menu.buildFromTemplate([
    { label: `Code: ${showCode(view.code)}`, enabled: false },
    {
      label: 'Show the code in the box',
      type: 'checkbox',
      checked: view.showCode,
      click: () => {
        show({ showCode: !view.showCode });
        box.showInactive();
      },
    },
    { label: 'Make a new code', click: () => connect(makeCode()) },
    { type: 'separator' },
    {
      label: 'Show the box',
      type: 'checkbox',
      checked: box.isVisible(),
      click: () => (box.isVisible() ? box.hide() : box.showInactive()),
    },
    {
      label: 'Open when this computer starts',
      type: 'checkbox',
      checked: app.getLoginItemSettings().openAtLogin,
      click: ({ checked }) => app.setLoginItemSettings({ openAtLogin: checked }),
    },
    { type: 'separator' },
    { label: 'Quit and stay connected', click: () => app.quit() },
    { label: 'Disconnect and quit', click: closeForGood },
  ]);

function start() {
  view = {
    code: loadCode(),
    showCode: false,
    connected: false,
    heard: null,
    settings: loadSettings(),
    settingsOpen: false,
  };

  box = new BrowserWindow({
    ...SIZES[view.settings.size],
    show: false,
    frame: false,
    transparent: true,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    hasShadow: false,
    title: 'Zincintic Timer',
    focusable: false,
    webPreferences: { preload: join(__dirname, 'preload.js'), backgroundThrottling: false, spellcheck: false },
  });
  // Stays above other windows, full-screen ones too.
  box.setAlwaysOnTop(true, 'screen-saver');
  place();
  box.on('moved', rememberPlace);
  screen.on('display-metrics-changed', place);
  screen.on('display-added', place);
  screen.on('display-removed', place);
  box.once('ready-to-show', () => box.showInactive());
  box.loadFile(join(__dirname, 'box.html'));

  tray = new Tray(nativeImage.createFromPath(join(__dirname, 'icon.png')).resize({ width: 32, height: 32 }));
  tray.setToolTip('Zincintic Timer');
  const openMenu = () => tray.popUpContextMenu(menu());
  tray.on('click', openMenu);
  tray.on('right-click', openMenu);

  ipcMain.on('ready', () => show({}));
  ipcMain.on('menu', openMenu);
  // Windows has its own menu for the part that can be dragged.
  box.on('system-context-menu', (event) => {
    event.preventDefault();
    openMenu();
  });
  ipcMain.on('openSettings', (_event, settingsOpen: boolean) => {
    show({ settingsOpen });
    place();
  });
  ipcMain.on('change', (_event, changes: Partial<Settings>) => changeSettings(changes));
  ipcMain.on('narrow', (_event, fits: boolean) => {
    narrow = fits;
    place();
  });
  ipcMain.on('close', closeForGood);
  powerMonitor.on('resume', () => link.reconnect());
  connect(view.code);
}

// Opening it a second time shows the box that is already there.
if (app.requestSingleInstanceLock()) {
  app.on('second-instance', () => box?.showInactive());
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(start);
} else {
  app.quit();
}
