import type { Circuit } from '../circuits.ts';
import { line } from './line.ts';

export const COOLANT: Circuit = {
  id: 'coolant',
  name: 'Coolant Circuit',
  intro: 'A spiral that winds inward. The floors are slick, so every step slides.',
  props: {
    always: ['crate', 'coolant-tank'],
    sometimes: ['battery', 'repair-kit', 'data-chip'],
    special: [['coolant-vat'], ['ice-pylon']],
  },
  joining: ['coolant-pump', 'frost-howitzer', 'cryo-nanite'],
  richness: 1.2,
  slick: true,
  rooms: [
    {
      x: 50, y: 50,
      enemies: ['cryo-nanite', 'cryo-nanite'],
      others: [
        ['coolant-spill'],
        ['live-conduit'],
        ['vat-carrier'],
        ['ice-auger'],
      ],
    },
    {
      x: 200, y: 50,
      enemies: ['heat-sink'],
      others: [
        ['thermal-exhaust'],
        ['coolant-spill', 'cryo-nanite'],
        ['relief-valve', 'cryo-nanite'],
        ['crane-magnet'],
      ],
    },
    { x: 350, y: 50, guard: 'mini', enemies: ['cryo-mainframe'] },
    {
      x: 350, y: 270,
      enemies: ['heat-sink', 'cryo-nanite'],
      others: [
        ['live-conduit', 'coolant-pump'],
        ['thermal-exhaust', 'cryo-nanite'],
        ['ice-auger', 'antifreeze-unit'],
        ['crane-magnet', 'vat-carrier'],
      ],
    },
    {
      x: 200, y: 270,
      enemies: ['cryo-nanite', 'cryo-nanite', 'cryo-nanite'],
      others: [
        ['coolant-spill', 'live-conduit'],
        ['live-conduit', 'thermal-exhaust'],
        ['relief-valve', 'crane-magnet'],
        ['ice-auger', 'cryo-nanite', 'antifreeze-unit'],
      ],
    },
    { x: 50, y: 270, guard: 'mini', enemies: ['cryo-mainframe', 'cryo-nanite'] },
    {
      x: 50, y: 160,
      enemies: ['heat-sink', 'heat-sink'],
      others: [
        ['thermal-exhaust', 'coolant-spill'],
        ['live-conduit', 'heat-sink', 'coolant-pump'],
        ['frost-howitzer', 'heat-sink'],
        ['vat-carrier', 'ice-auger'],
        ['relief-valve', 'coolant-spill', 'antifreeze-unit'],
      ],
    },
    { x: 200, y: 160, enemies: ['cryo-nanite', 'coolant-pump'], others: [['vat-carrier']], guard: 'boss' },
  ],
  wires: line(0, 1, 2, 3, 4, 5, 6, 7),
  loot: [
    'frost-flail', 'coolant-tank', 'ice-drone', 'trident-node', 'coil-crossbow', 'piston-maul',
    'twin-shards', 'rail-rifle', 'antenna-helm', 'fiber-cloak', 'wrist-coil', 'quiet-boots',
    'decoy-drone', 'wall-panel', 'foam-canister', 'ice-trap', 'skid-boots', 'mirror-visor',
    'mirror-shield', 'magnet-boots', 'task-scheduler',
    'cold-edge', 'icicle-pike', 'frost-string', 'cryo-sledge', 'frost-pick', 'cryo-blaster',
    'flare-gun', 'storm-ball', 'cold-cable', 'frost-rod',
  ],
};
