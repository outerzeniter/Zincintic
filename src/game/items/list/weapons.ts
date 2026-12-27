import {
  block, burn, charge, chill, damage, draw, echo, heal, keep, poison, power, shock, thorns, weaken,
} from '../../fight/effects.ts';
import type { Item } from '../items.ts';
import { cards, perk, weapon, ALL } from './make.ts';

export const WEAPONS: Item[] = [
  weapon(
    'Swords', 'Arc Blade', 'A bare conductor with a grip. The spark goes wherever it likes.',
    perk('Arcing', 'attack', [damage(3, ALL)], 3),
    cards(1, 'Arc Sweep', 2, damage(16, ALL)),
    perk('Live Edge', 'beaten', [charge(1)]),
  ),
  weapon(
    'Swords', 'Fuse Saber', 'It burns down a little with every swing.',
    perk('Lit Fuse', 'attack', [burn(4)], 2),
    cards(1, 'Short Fuse', 1, damage(5), burn(7)),
    perk('Slow Burn', 'turnEnd', [burn(2, ALL)]),
  ),
  weapon(
    'Swords', 'Splitwire', 'One blade that frays into two halfway through a cut.',
    perk('Split', 'attack', [echo(1)], 4),
    cards(1, 'Split Cut', 2, damage(7, { times: 3 })),
    perk('Frayed', 'fightStart', [power(1)]),
  ),
  weapon(
    'Spears', 'Live Wire', 'Somebody forgot to turn it off. Hold the rubber end.',
    perk('Short Circuit', 'attack', [shock(3)], 2),
    cards(1, 'Shock Line', 1, damage(6), shock(4)),
    perk('Grounded', 'hurt', [block(4)]),
  ),
  weapon(
    'Spears', 'Long Probe', 'Made to test circuits from a safe distance.',
    perk('Reading', 'turnStart', [shock(1)]),
    cards(1, 'Deep Probe', 2, damage(17, { pierce: true })),
    perk('Found It', 'beaten', [draw(1), charge(1)]),
  ),
  weapon(
    'Spears', 'Trident Node', 'Three points, all of them connected.',
    perk('Third Point', 'attack', [damage(6, { pierce: true })], 3),
    cards(1, 'Three Points', 2, damage(6, { times: 3 })),
    perk('Three Corners', 'attack', [block(5)], 3),
  ),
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
    'Hammers', 'Ground Hammer', 'Every hit finds the shortest way to earth.',
    perk('Aftershock', 'attack', [weaken(3, ALL)], 2),
    cards(1, 'Ground Out', 2, damage(10, { all: true, pierce: true })),
    perk('Solid Ground', 'turnEnd', [block(2)]),
  ),
  weapon(
    'Hammers', 'Piston Maul', 'Salvaged from an engine that no longer needs it.',
    perk('Pressure', 'attack', [damage(10)], 3),
    cards(1, 'Piston Drop', 3, damage(28, { pierce: true })),
    perk('Full Stroke', 'attack', [charge(1)], 3),
  ),
  weapon(
    'Hammers', 'Breaker', 'Trips every fuse in the room, including yours.',
    perk('Tripped', 'attack', [shock(4)]),
    cards(1, 'Trip Breaker', 2, damage(10), weaken(8)),
    perk('Blackout', 'fightStart', [weaken(4, ALL)]),
  ),
  weapon(
    'Daggers', 'Short Pin', 'Pulled from a chip. Nobody has noticed yet.',
    perk('Pinpoint', 'attack', [damage(5, { pierce: true })], 3),
    cards(1, 'Pinprick', 0, damage(6)),
    perk('Quick Hands', 'fightStart', [draw(2)]),
  ),
  weapon(
    'Daggers', 'Twin Shards', 'Two halves of one broken screen.',
    perk('Matched Pair', 'attack', [echo(1)], 5),
    cards(1, 'Twin Cut', 1, damage(6, { times: 2 })),
    perk('Cutting Edge', 'fightStart', [power(1)]),
  ),
  weapon(
    'Daggers', 'Solder Knife', 'Still hot. It is always still hot.',
    perk('Molten Tip', 'attack', [burn(2)]),
    cards(1, 'Hot Solder', 1, damage(3), burn(9)),
    perk('Flux', 'beaten', [heal(3)]),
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
    'Flails', 'Frost Flail', 'The chain is so cold that it rings.',
    perk('Cold Iron', 'attack', [chill(1, ALL)]),
    cards(1, 'Cold Snap', 2, damage(12, ALL), chill(3, ALL)),
    perk('Frostbite', 'turnEnd', [damage(2, ALL)]),
  ),
  weapon(
    'Flails', 'Magnet Flail', 'It always swings back to you.',
    perk('Pull', 'attack', [block(3)], 2),
    cards(1, 'Reverse Field', 1, damage(6), block(6)),
    perk('Held Close', 'fightStart', [keep(4)]),
  ),
  weapon(
    'Flails', 'Buzz Flail', 'One note, held forever.',
    perk('Overtone', 'attack', [shock(2, ALL)], 3),
    cards(1, 'Feedback', 2, damage(6, { all: true, times: 2 })),
    perk('Loud', 'fightStart', [weaken(3, ALL)]),
  ),
  weapon(
    'Whips', 'Thorn Whip', 'Cut from the garden. It has not stopped growing.',
    perk('Barbs', 'attack', [poison(2)], 2),
    cards(1, 'Bramble', 2, damage(6, ALL), poison(4, ALL)),
    perk('Deep Barbs', 'fightStart', [thorns(2)]),
  ),
  weapon(
    'Whips', 'Live Cable', 'Five meters of bad wiring.',
    perk('Jolt', 'attack', [weaken(2)], 2),
    cards(1, 'Surge Line', 2, damage(10), burn(6)),
    perk('Bare Wire', 'hurt', [damage(4, ALL)]),
  ),
  weapon(
    'Whips', 'Data Lash', 'Every crack of it copies something.',
    perk('Download', 'attack', [draw(1)], 3),
    cards(1, 'Overwrite', 1, damage(6), weaken(4)),
    perk('Cache', 'turnStart', [draw(1)], 2),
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
];
