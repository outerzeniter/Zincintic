import { contextBridge, ipcRenderer } from 'electron';

import type { View } from './view.ts';

const bridge = {
  onView: (listener: (view: View) => void) => {
    ipcRenderer.on('view', (_event, view: View) => listener(view));
    ipcRenderer.send('ready');
  },
  /** The same menu as the icon next to the clock. */
  openMenu: () => ipcRenderer.send('menu'),
};

export type Bridge = typeof bridge;
contextBridge.exposeInMainWorld('zincintic', bridge);
