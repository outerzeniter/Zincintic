import type { Circuit } from '../circuits.ts';
import { line } from './line.ts';

export const DARK: Circuit = {
  id: 'dark',
  name: 'Dark Circuit',
  intro: 'Rooms stay hidden until you clear the one next to them. Dead ends hold extra loot.',
  props: {
    always: ['crate', 'void-cell'],
    sometimes: ['battery', 'repair-kit', 'data-chip'],
    special: [['gravity-well'], ['phase-gate', 'phase-gate']],
  },
  joining: ['signal-jammer', 'orbital-relay', 'ghost-process'],
  richness: 1.6,
  hidden: true,
  rooms: [
    {
      x: 50, y: 270,
      enemies: ['ghost-process', 'ghost-process'],
      others: [
        ['ghost-process', 'signal-jammer'],
        ['dead-pixel'],
        ['rift-stalker'],
        ['ghost-process', 'echo-beacon'],
      ],
    },
    {
      x: 50, y: 160,
      enemies: ['stealth-turret'],
      others: [
        ['faulty-storage'],
        ['ghost-process', 'dead-pixel'],
        ['void-miner', 'ghost-process'],
        ['tractor-beam'],
      ],
    },
    { x: 50, y: 50, enemies: ['sleeper-daemon', 'ghost-process'], treasure: true },
    {
      x: 150, y: 160, guard: 'mini',
      enemies: ['sleeper-daemon', 'ghost-process'],
      others: [
        ['dead-pixel', 'signal-jammer'],
        ['blackout-unit', 'echo-beacon'],
        ['rift-stalker', 'tractor-beam'],
      ],
    },
    { x: 150, y: 270, enemies: ['faulty-storage'], treasure: true },
    {
      x: 250, y: 160,
      enemies: ['stealth-turret', 'ghost-process'],
      others: [
        ['dead-pixel', 'dead-pixel'],
        ['stealth-turret', 'signal-jammer'],
        ['orbital-relay', 'dead-pixel'],
        ['void-miner', 'rift-stalker'],
        ['blackout-unit', 'ghost-process', 'echo-beacon'],
      ],
    },
    {
      x: 250, y: 50,
      enemies: ['sleeper-daemon', 'sleeper-daemon'],
      others: [
        ['dead-pixel', 'sleeper-daemon'],
        ['stealth-turret', 'signal-jammer'],
        ['blackout-unit', 'tractor-beam'],
        ['void-miner', 'sleeper-daemon'],
      ],
    },
    { x: 250, y: 270, guard: 'mini', enemies: ['ghost-process', 'ghost-process', 'ghost-process'], treasure: true },
    { x: 350, y: 50, enemies: ['ghost-process', 'echo-beacon'], others: [['dead-pixel']], guard: 'boss' },
  ],
  wires: [...line(0, 1, 3, 5, 6, 8), ...line(1, 2), ...line(3, 4), ...line(5, 7)],
  loot: [
    'lantern-staff', 'shadow-boots', 'echo-scanner', 'capacitor-cannon', 'key-reader', 'static-crown',
    'battery-vest', 'beacon-staff', 'data-lash',
    'null-edge', 'core-sampler', 'latency-bow', 'gavel', 'phantom-edge', 'packet-launcher',
    'echo-chain', 'tail-recursion', 'eclipse-staff',
  ],
};
