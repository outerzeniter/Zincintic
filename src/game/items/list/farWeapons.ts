import {
  block, burn, charge, chill, cleanse, damage, delay, draw, echo, heal, poison, power, rust, shock,
  weaken,
} from '../../fight/effects.ts';
import type { Item } from '../items.ts';
import { ALL, cards, perk, weapon } from './make.ts';

/** Weapons that hit harder from far away. */
export const FAR_WEAPONS: Item[] = [
  weapon(
    'Bows', 'Volt Bow', 'It hums louder the longer you hold the string.',
    perk('Stored Volts', 'fightStart', [power(2)]),
    cards(1, 'Chain Bolt', 2, damage(14, ALL)),
    perk('Static Nock', 'attack', [shock(3, ALL)], 2),
  ),
  weapon(
    'Bows', 'Coil Crossbow', 'Slow to wind, hard to argue with.',
    perk('Wind Up', 'turnStart', [charge(1)], 2),
    cards(1, 'Wound Coil', 3, damage(30)),
    perk('Taut String', 'fightStart', [echo(1)]),
  ),
  weapon(
    'Bows', 'Relay Bow', 'Each arrow tells the next one where to go.',
    perk('Pass It On', 'attack', [draw(1)], 2),
    cards(1, 'Relay Shot', 1, damage(6), draw(2)),
    perk('Relay Race', 'beaten', [charge(2)]),
  ),
  weapon(
    'Bows', 'Ember Recurve', 'The string is a heating coil.',
    perk('Preheated', 'fightStart', [burn(5, ALL)]),
    cards(1, 'Fire Arrow', 2, damage(11), burn(8)),
    perk('Cinders', 'attack', [burn(2, ALL)], 2),
  ),
  weapon(
    'Bows', 'Frost String', 'It sings one very high note.',
    perk('High Note', 'attack', [chill(2, ALL)], 2),
    cards(1, 'Hail', 2, damage(5, { all: true, times: 2 }), chill(2, ALL)),
    perk('Still Air', 'turnEnd', [chill(1)]),
  ),
  weapon(
    'Bows', 'Spore Bow', 'Aim for the lungs, if it has any.',
    perk('Airborne', 'attack', [poison(1, ALL)]),
    cards(1, 'Puffball', 2, damage(8), poison(5, ALL)),
    perk('Germinate', 'turnEnd', [poison(1)]),
  ),
  weapon(
    'Bows', 'Latency Bow', 'The arrow lands after the argument is over.',
    perk('Ping Time', 'attack', [delay(1)], 3),
    cards(1, 'Late Arrival', 2, damage(15), delay(2)),
    perk('Buffered', 'fightStart', [echo(1)]),
  ),
  weapon(
    'Bows', 'Twin Limb', 'Two strings, one opinion.',
    perk('Second String', 'attack', [damage(6)], 2),
    cards(1, 'Split Shot', 2, damage(8, { times: 2 })),
    perk('Steady Hands', 'turnStart', [block(2)]),
  ),
  weapon(
    'Blasters', 'Spark Pistol', 'The safety fell off years ago.',
    perk('Loose Sparks', 'attack', [damage(2, ALL)], 2),
    cards(1, 'Double Tap', 1, damage(6, { times: 2 })),
    perk('Reload', 'turnStart', [charge(1)], 3),
  ),
  weapon(
    'Blasters', 'Rail Rifle', 'Two rails, one straight line, no second opinion.',
    perk('Line Up', 'turnStart', [shock(2)]),
    cards(1, 'Rail Shot', 2, damage(20, { pierce: true })),
    perk('Clean Shot', 'beaten', [draw(2)]),
  ),
  weapon(
    'Blasters', 'Capacitor Cannon', 'It saves up. Then it does not.',
    perk('Stored Charge', 'turnStart', [charge(2)], 3),
    cards(1, 'Full Discharge', 3, damage(22, ALL)),
    perk('Residue', 'attack', [shock(3, ALL)], 2),
  ),
  weapon(
    'Blasters', 'Cryo Blaster', 'Set to stun. The other setting is broken.',
    perk('Coolant Feed', 'attack', [chill(3)]),
    cards(1, 'Snap Freeze', 2, damage(12), chill(7)),
    perk('Heat Exchange', 'turnStart', [block(2)]),
  ),
  weapon(
    'Blasters', 'Acid Sprayer', 'Works on limescale, armor and hope.',
    perk('Fine Mist', 'attack', [rust(1, ALL)]),
    cards(1, 'Hose Down', 2, damage(6, ALL), poison(3, ALL), rust(2, ALL)),
    perk('Etching', 'attack', [poison(2)], 2),
  ),
  weapon(
    'Blasters', 'Pulse Repeater', 'It only knows one word, and it says it a lot.',
    perk('Suppressing Fire', 'attack', [weaken(2)], 2),
    cards(1, 'Burst', 2, damage(4, { times: 4 })),
    perk('Spin Up', 'fightStart', [power(1)]),
  ),
  weapon(
    'Blasters', 'Flare Gun', 'For emergencies. This counts.',
    perk('Signal', 'fightStart', [burn(4, ALL), draw(1)]),
    cards(1, 'Mayday', 2, damage(6), burn(11)),
    perk('Burning Bright', 'attack', [burn(3)], 2),
  ),
  weapon(
    'Blasters', 'Packet Launcher', 'Delivery confirmed on impact.',
    perk('Payload', 'attack', [damage(4, ALL)], 2),
    cards(1, 'Large File', 3, damage(18, ALL), shock(3, ALL)),
    perk('Retransmit', 'fightStart', [echo(1)]),
  ),
  weapon(
    'Staffs', 'Lantern Staff', 'The only light down here that is on your side.',
    perk('Warm Light', 'turnEnd', [heal(1)]),
    cards(1, 'Flare', 2, damage(14), heal(4)),
    perk('Blinding', 'attack', [weaken(4, ALL)], 3),
  ),
  weapon(
    'Staffs', 'Root Staff', 'Plant it, and the floor remembers being soil.',
    perk('Take Root', 'turnStart', [block(2)]),
    cards(1, 'Upheaval', 2, damage(10, ALL), poison(3, ALL)),
    perk('Photosynthesis', 'beaten', [heal(4)]),
  ),
  weapon(
    'Staffs', 'Beacon Staff', 'Someone, somewhere, can see this.',
    perk('Signal Fire', 'fightStart', [burn(6, ALL)]),
    cards(1, 'Beam', 2, damage(18)),
    perk('Rally', 'fightStart', [power(2)]),
  ),
  weapon(
    'Staffs', 'Frost Rod', 'Somewhere, a freezer is missing its core.',
    perk('Cold Front', 'turnStart', [chill(1, ALL)]),
    cards(1, 'Blizzard', 2, damage(6, ALL), chill(5, ALL)),
    perk('Preserve', 'turnEnd', [heal(1)]),
  ),
  weapon(
    'Staffs', 'Spore Crook', 'The flock is very, very small.',
    perk('Shepherd', 'attack', [poison(1, ALL)], 2),
    cards(1, 'Rot', 1, poison(4), weaken(3)),
    perk('Compost', 'beaten', [heal(3), draw(1)]),
  ),
  weapon(
    'Staffs', 'Ground Rod', 'Every bad charge ends here.',
    perk('Discharge', 'turnStart', [cleanse(2)]),
    cards(1, 'Earth Fault', 2, damage(12), shock(5)),
    perk('Safety First', 'turnEnd', [block(2)]),
  ),
  weapon(
    'Staffs', 'Root Wand', 'Type carefully. It does what you say.',
    perk('Elevated Rights', 'support', [power(1)], 4),
    cards(1, 'Force Remove', 2, damage(20)),
    perk('Kernel Panic', 'attack', [weaken(3, ALL)], 2),
  ),
  weapon(
    'Staffs', 'Eclipse Staff', 'It borrows light and does not return it.',
    perk('Borrowed Light', 'attack', [heal(1)]),
    cards(1, 'Dark Beam', 2, damage(13), heal(6)),
    perk('Dead Pixel', 'turnStart', [damage(3)]),
  ),
];
