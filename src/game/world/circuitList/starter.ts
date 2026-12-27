import type { Circuit } from '../circuits.ts';
import { line } from './line.ts';

export const STARTER: Circuit = {
  id: 'starter',
  name: 'Starter Circuit',
  intro: 'One clean loop of six rooms.',
  props: {
    always: ['crate', 'fuel-cell'],
    sometimes: ['battery', 'repair-kit', 'data-chip'],
    special: [['tesla-coil'], ['amplifier']],
  },
  joining: ['patch-bot', 'packet-mortar', 'voltage-spike'],
  richness: 1,
  chip: true,
  rooms: [
    { x: 80, y: 60, enemies: ['sentry-node', 'voltage-spike'] },
    {
      x: 200, y: 60,
      enemies: ['packet-sniffer', 'packet-sniffer'],
      others: [
        ['blown-fuse', 'packet-sniffer'],
        ['watchdog', 'voltage-spike'],
        ['frame-skipper', 'voltage-spike'],
        ['tether-drone', 'packet-sniffer'],
      ],
    },
    {
      x: 320, y: 60, guard: 'mini',
      enemies: ['laser-drone', 'voltage-spike', 'voltage-spike'],
      others: [
        ['magnetron', 'blown-fuse'],
        ['watchdog', 'patch-bot'],
        ['power-leech', 'case-fan'],
        ['mine-layer', 'blown-fuse'],
      ],
    },
    {
      x: 320, y: 260,
      enemies: ['arc-welder', 'voltage-spike'],
      others: [
        ['magnetron', 'packet-sniffer'],
        ['blown-fuse', 'blown-fuse', 'voltage-spike'],
        ['mine-layer', 'frame-skipper'],
        ['tether-drone', 'watchdog', 'case-fan'],
      ],
    },
    {
      x: 200, y: 260,
      enemies: ['sentry-node', 'packet-sniffer'],
      others: [
        ['arc-welder', 'blown-fuse'],
        ['watchdog', 'laser-drone', 'patch-bot'],
        ['packet-mortar', 'watchdog'],
        ['power-leech', 'tether-drone'],
        ['frame-skipper', 'laser-drone', 'case-fan'],
      ],
    },
    { x: 80, y: 260, enemies: ['voltage-spike', 'blown-fuse'], others: [['packet-sniffer', 'case-fan']], guard: 'boss' },
  ],
  wires: [
    ...line(0, 1, 2),
    { from: 2, to: 3, path: 'M320 90v30l14 14v52l-14 14v30' },
    ...line(3, 4, 5),
    { from: 5, to: 0, path: 'M80 230v-30l-14-14v-52l14-14v-30', decoration: true },
  ],
  loot: [
    'fuse-saber', 'splitwire', 'live-wire', 'long-probe', 'volt-bow', 'ground-hammer', 'short-pin',
    'spark-pistol', 'visor-helm', 'scout-hood', 'coil-harness', 'grip-glove', 'knuckle-guard',
    'ground-boots', 'spring-boots', 'repair-drone', 'pulse-shield', 'wall-scanner', 'loot-finder',
    'snare-mine', 'shock-tile', 'buzz-flail', 'live-cable', 'spike-cuffs', 'spark-drone', 'tripwire',
    'lag-spike', 'interrupt-switch',
    'toggle-blade', 'turbo-katana', 'lightning-rod', 'bus-lance', 'ember-recurve', 'thermite-mallet',
    'rivet-hammer', 'cache-knife', 'rust-nail', 'pulse-repeater', 'ember-chain', 'wrecking-ball',
    'fiber-whip', 'jumper-cable', 'ground-rod',
  ],
};
