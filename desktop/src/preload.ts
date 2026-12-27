import { contextBridge, ipcRenderer } from 'electron';

import type { Settings, View } from './view.ts';

const bridge = {
  onView: (listener: (view: View) => void) => {
    ipcRenderer.on('view', (_event, view: View) => listener(view));
    ipcRenderer.send('ready');
  },
  /** The same menu as the icon next to the clock. */
  openMenu: () => ipcRenderer.send('menu'),
  openSettings: (open: boolean) => ipcRenderer.send('openSettings', open),
  change: (changes: Partial<Settings>) => ipcRenderer.send('change', changes),
  /** Disconnects the phone and quits. */
  close: () => ipcRenderer.send('close'),
};

export type Bridge = typeof bridge;
contextBridge.exposeInMainWorld('zincintic', bridge);
