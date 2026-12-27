// The desktop app: a small box in the bottom right corner that shows the timer of the phone.

import { randomInt } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { app, BrowserWindow, ipcMain, Menu, nativeImage, net, powerMonitor, screen, Tray } from 'electron';

import { newCode, readCode, RELAY, showCode } from '../../src/game/study/computerLink.ts';
import { listen } from './relay.ts';
import type { View } from './view.ts';

const SIZE = { width: 250, height: 118 };
/** Space between the box and the edges of the screen. */
const MARGIN = 10;
/** Another relay can be used for testing. */
const relay = process.env.ZINCINTIC_RELAY || RELAY;

let view: View;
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

/** The corner of the main screen, above the taskbar. */
function toCorner() {
  const { x, y, width, height } = screen.getPrimaryDisplay().workArea;
  box.setBounds({ ...SIZE, x: x + width - SIZE.width - MARGIN, y: y + height - SIZE.height - MARGIN });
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
    { label: 'Quit', click: () => app.quit() },
  ]);

function start() {
  view = { code: loadCode(), showCode: false, connected: false, heard: null };

  box = new BrowserWindow({
    ...SIZE,
    show: false,
    frame: false,
    transparent: true,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    hasShadow: false,
    title: 'Zincintic Timer',
    // Clicking the box shouldn't take the keyboard away from what you are typing in.
    focusable: false,
    webPreferences: { preload: join(__dirname, 'preload.js'), backgroundThrottling: false, spellcheck: false },
  });
  // Stays above other windows, full-screen ones too.
  box.setAlwaysOnTop(true, 'screen-saver');
  toCorner();
  screen.on('display-metrics-changed', toCorner);
  screen.on('display-added', toCorner);
  screen.on('display-removed', toCorner);
  box.once('ready-to-show', () => box.showInactive());
  box.loadFile(join(__dirname, 'box.html'));

  tray = new Tray(nativeImage.createFromPath(join(__dirname, 'icon.png')).resize({ width: 32, height: 32 }));
  tray.setToolTip('Zincintic Timer');
  const openMenu = () => tray.popUpContextMenu(menu());
  tray.on('click', openMenu);
  tray.on('right-click', openMenu);

  ipcMain.on('ready', () => show({}));
  ipcMain.on('menu', openMenu);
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
