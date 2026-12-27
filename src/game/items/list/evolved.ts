import {
  block, burn, charge, chill, cleanse, damage, delay, draw, echo, heal, keep, poison, power, rush, shock,
  thorns, weaken,
} from '../../fight/effects.ts';
import type { Item } from '../items.ts';
import { cards, perk, weapon, armor, tool, evolved, ALL } from './make.ts';

/** Each is made by merging the two items named first. They never turn up as loot. */
export const EVOLVED: Item[] = [
  evolved(
    ['arc-blade', 'fuse-saber'],
    weapon(
      'Swords', 'Plasma Edge', 'The arc met the fuse, and neither of them let go.',
      perk('Fourth State', 'attack', [shock(3), burn(3)], 3),
      cards(1, 'Ignite', 1, burn(12)),
      perk('White Heat', 'fightStart', [power(2)]),
    ),
    [
      cards(5, 'Plasma Slash', 1, damage(7), burn(2)),
      cards(1, 'Sunfall', 2, damage(14, ALL), burn(6, ALL)),
    ],
  ),
  evolved(
    ['volt-bow', 'relay-bow'],
    weapon(
      'Bows', 'Storm Array', 'Every arrow is a weather report.',
      perk('Storm Front', 'attack', [damage(4, ALL), draw(1)], 2),
      cards(1, 'Eye of the Storm', 3, damage(26, ALL)),
      perk('Pressure Drop', 'turnStart', [shock(2, ALL)]),
    ),
    [
      cards(4, 'Thunderbolt', 2, damage(15), shock(3)),
      cards(2, 'Relay Shot', 1, damage(6), draw(2)),
    ],
  ),
  evolved(
    ['ground-hammer', 'piston-maul'],
    weapon(
      'Hammers', 'Quake Driver', 'An engine that only knows one direction.',
      perk('Tectonic', 'attack', [damage(6, ALL)], 2),
      cards(1, 'Settle', 1, block(10)),
      perk('Magnitude', 'beaten', [power(2)]),
    ),
    [
      cards(4, 'Tremor', 2, damage(14, { pierce: true }), weaken(2)),
      cards(1, 'Fault Line', 3, damage(22, { all: true, pierce: true })),
    ],
  ),
  evolved(
    ['rail-rifle', 'capacitor-cannon'],
    weapon(
      'Blasters', 'Singularity Rifle', 'It does not fire. It invites.',
      perk('Gravity', 'turnStart', [charge(1)], 2),
      cards(1, 'Collapse', 2, damage(24, { pierce: true })),
      perk('No Escape', 'attack', [shock(4, ALL)], 3),
    ),
    [
      cards(4, 'Pull', 1, damage(9, { pierce: true })),
      cards(1, 'Event Horizon', 3, damage(26, ALL), weaken(6, ALL)),
    ],
  ),
  evolved(
    ['frost-flail', 'ice-drone'],
    weapon(
      'Flails', 'Glacier Engine', 'Very slow. Also completely unstoppable.',
      perk('Ice Age', 'turnEnd', [chill(2, ALL)]),
      cards(1, 'Calve', 2, damage(10, { times: 2 })),
      perk('Permafrost', 'turnStart', [block(3)]),
    ),
    [
      cards(5, 'Glacial Swing', 1, damage(6, ALL), chill(1, ALL)),
      cards(1, 'Whiteout', 2, damage(12, ALL), chill(4, ALL)),
    ],
  ),
  evolved(
    ['thorn-whip', 'seed-trap'],
    weapon(
      'Whips', 'Venom Loop', 'Written in green, runs forever.',
      perk('Infinite Loop', 'turnStart', [poison(1, ALL)]),
      cards(1, 'Bitter Root', 1, poison(5), weaken(5)),
      perk('Harvest', 'beaten', [heal(4)]),
    ),
    [
      cards(5, 'Fang', 1, damage(4), poison(2)),
      cards(1, 'Full Bloom', 2, poison(7, ALL)),
    ],
  ),
  evolved(
    ['visor-helm', 'antenna-helm'],
    armor(
      'helmet', 'Oracle Helm', 'It already knows what you are about to read.',
      cards(2, 'Foresight', 0, draw(2), block(2)),
      perk('Prediction', 'turnStart', [draw(1)], 2),
      cards(1, 'Foretell', 1, echo(1), draw(1)),
      perk('Inevitable', 'fightStart', [shock(4, ALL)]),
    ),
  ),
  evolved(
    ['bark-plate', 'thorn-mail'],
    armor(
      'chest', 'Hedgehog Array', 'Round on the inside.',
      cards(4, 'Briar Wall', 1, block(6), thorns(1)),
      perk('All Points', 'fightStart', [thorns(3)]),
      cards(1, 'Curl Up', 2, block(16)),
      perk('Photocell', 'turnStart', [heal(1)]),
    ),
  ),
  evolved(
    ['grip-glove', 'knuckle-guard'],
    armor(
      'gauntlets', 'Titan Grip', 'Opens any jar. Opens any door. Opens any wall.',
      cards(2, 'Titan Fist', 1, damage(9), block(3)),
      perk('Unshaken', 'fightStart', [power(1), keep(4)]),
      cards(1, 'Meteor Punch', 3, damage(32)),
      perk('Heavy Hands', 'attack', [weaken(4)], 3),
    ),
  ),
  evolved(
    ['shadow-boots', 'quiet-boots'],
    armor(
      'boots', 'Eclipse Boots', 'For one step, there is no light at all.',
      cards(2, 'Eclipse', 1, weaken(6, ALL), draw(1)),
      perk('Totality', 'turnStart', [weaken(3, ALL)], 2),
      cards(1, 'Corona', 1, burn(6, ALL)),
      perk('Penumbra', 'support', [echo(1)], 4),
    ),
  ),
  evolved(
    ['scout-drone', 'spark-drone'],
    tool(
      'Drones', 'Hive Drone', 'It left as one. It came back as many.',
      cards(2, 'Swarm', 1, damage(2, { all: true, times: 3 }), draw(1)),
      perk('Busy Bees', 'turnEnd', [damage(3, ALL)]),
      cards(1, 'Sting', 0, damage(4), poison(2)),
      perk('Queen Bit', 'turnStart', [power(1)], 3),
    ),
  ),
  evolved(
    ['pulse-shield', 'bubble-field'],
    tool(
      'Shields', 'Aegis Field', 'Nothing gets in. Bring snacks.',
      cards(2, 'Aegis', 1, block(9), cleanse(4)),
      perk('Standing Wave', 'fightStart', [keep(8), block(6)]),
      cards(1, 'Nova', 2, block(8), damage(12, ALL)),
      perk('Clean Room', 'turnStart', [cleanse(3)]),
    ),
  ),
  evolved(
    ['lag-spike', 'interrupt-switch'],
    tool(
      'Clocks', 'Real-Time Kernel', 'Now means now.',
      cards(2, 'Preempt', 1, rush(1), delay(1)),
      perk('Zero Latency', 'fightStart', [rush(2)]),
      cards(1, 'Halt', 2, rush(3)),
      perk('Tick Rate', 'turnStart', [charge(1)], 3),
    ),
  ),
];
