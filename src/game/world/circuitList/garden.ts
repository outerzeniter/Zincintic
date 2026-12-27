import type { Circuit } from '../circuits.ts';
import { line } from './line.ts';

export const GARDEN: Circuit = {
  id: 'garden',
  name: 'Garden Circuit',
  intro: 'The path branches, and you choose which way to grow. Every branch leads to the boss.',
  props: {
    always: ['crate', 'spore-pod'],
    sometimes: ['battery', 'repair-kit', 'data-chip'],
    special: [['bio-reactor'], ['thorn-hedge']],
  },
  joining: ['spam-relay', 'spam-cannon', 'malware-pod'],
  richness: 1.4,
  rooms: [
    {
      x: 50, y: 160,
      enemies: ['wire-stripper', 'wire-stripper'],
      others: [
        ['wire-stripper', 'spam-relay'],
        ['pin-crusher'],
        ['rust-mite', 'rust-mite'],
        ['seed-launcher', 'wire-stripper'],
      ],
    },
    {
      x: 150, y: 50, guard: 'mini',
      enemies: ['malware-pod', 'malware-pod'],
      others: [
        ['malware-pod', 'spam-relay'],
        ['memory-dump'],
        ['grapple-vine', 'bot-herder'],
        ['rust-mite', 'seed-launcher'],
      ],
    },
    { x: 150, y: 160, guard: 'mini', enemies: ['corroded-server'] },
    {
      x: 150, y: 270, guard: 'mini',
      enemies: ['wire-stripper', 'malware-pod'],
      others: [
        ['pin-crusher', 'spam-relay'],
        ['memory-dump'],
        ['trojan-horse'],
        ['grapple-vine', 'rust-mite'],
      ],
    },
    {
      x: 250, y: 50,
      enemies: ['corroded-server', 'malware-pod'],
      others: [
        ['memory-dump', 'spam-relay'],
        ['spam-cannon', 'pin-crusher'],
        ['trojan-horse', 'bot-herder'],
        ['seed-launcher', 'grapple-vine'],
      ],
    },
    {
      x: 250, y: 160,
      enemies: ['wire-stripper', 'wire-stripper', 'malware-pod'],
      others: [
        ['wire-stripper', 'wire-stripper', 'spam-relay'],
        ['pin-crusher', 'wire-stripper'],
        ['trojan-horse', 'rust-mite'],
        ['rust-mite', 'rust-mite', 'bot-herder'],
      ],
    },
    { x: 250, y: 270, enemies: ['corroded-server', 'wire-stripper'] },
    { x: 350, y: 160, enemies: ['wire-stripper', 'malware-pod'], others: [['rust-mite', 'spam-relay']], guard: 'boss' },
  ],
  wires: [...line(0, 1, 4, 7), ...line(0, 2, 5, 7), ...line(0, 3, 6, 7)],
  loot: [
    'thorn-whip', 'bark-plate', 'seed-trap', 'relay-bow', 'breaker', 'solder-knife', 'bubble-field',
    'thorn-mail', 'root-staff', 'heat-scanner', 'magnet-flail', 'relay-glove',
    'rust-cutter', 'acid-lance', 'spore-bow', 'twin-limb', 'rust-anchor', 'venom-pin', 'acid-sprayer',
    'toxic-censer', 'acid-lash', 'spore-crook', 'root-wand',
  ],
};
