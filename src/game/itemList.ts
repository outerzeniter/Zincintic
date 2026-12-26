// Every item in the game, as plain data. The codex, loot, equipment, upgrades and fights all read
// this list.
//
// To add one, copy a similar item below, give it its own name, and add its id (the name in lower
// case, with dashes for spaces) to a Circuit's loot in circuits.ts. An item has:
//   - a line of text about it
//   - the cards it puts in your deck (weapons get theirs from their class)
//   - perk(name, moment, effects, every): the effect only it has. Moments are in effects.ts.
//   - two extras that upgrades can add: more cards, or another perk
// Its picture is in src/art/items.ts, and its class's picture is used until it has its own.

import {
  block, burn, charge, chill, cleanse, damage, delay, draw, echo, type Effect, heal, keep, type Perk, poison,
  power, rush, shock, thorns, type Trigger, weaken,
} from './effects.ts';
import type { Card, CardStack, Extra, Item, Slot } from './items.ts';

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

const card = (name: string, cost: number, ...effects: Effect[]): Card => ({
  id: slug(name),
  name,
  cost,
  effects,
});

const cards = (count: number, name: string, cost: number, ...effects: Effect[]): CardStack => ({
  card: card(name, cost, ...effects),
  count,
});

const perk = (name: string, when: Trigger, effects: Effect[], every?: number): Perk => ({
  name,
  when,
  effects,
  every,
});

/** The main attack of each weapon class. */
const WEAPON_CARDS: Record<string, CardStack> = {
  Swords: cards(5, 'Slash', 1, damage(6)),
  Spears: cards(5, 'Stab', 1, damage(4), block(3)),
  Bows: cards(4, 'Drawn Shot', 2, damage(13)),
  Hammers: cards(4, 'Smash', 2, damage(12, { pierce: true })),
  Daggers: cards(6, 'Jab', 1, damage(4), draw(1)),
  Blasters: cards(3, 'Blast', 1, damage(8)),
  Flails: cards(5, 'Swing', 1, damage(5, { all: true }), weaken(1, { all: true })),
  Whips: cards(5, 'Lash', 1, damage(4), burn(3)),
  Staffs: cards(5, 'Glow', 1, damage(5), heal(1)),
};

const ARMOR: Record<Exclude<Slot, 'weapon' | 'tool'>, { itemClass: string; health: number }> = {
  helmet: { itemClass: 'Helmets', health: 3 },
  chest: { itemClass: 'Chestplates', health: 0 },
  gauntlets: { itemClass: 'Gauntlets', health: 1 },
  boots: { itemClass: 'Boots', health: 1 },
};

const weapon = (itemClass: string, name: string, text: string, own: Perk, ...extras: Extra[]): Item => ({
  id: slug(name),
  name,
  slot: 'weapon',
  itemClass,
  text,
  cards: [WEAPON_CARDS[itemClass]],
  perk: own,
  health: 0,
  healthPerEnhance: 0,
  extras,
});

const armor = (
  slot: keyof typeof ARMOR,
  name: string,
  text: string,
  main: CardStack,
  own: Perk,
  ...extras: Extra[]
): Item => ({
  id: slug(name),
  name,
  slot,
  itemClass: ARMOR[slot].itemClass,
  text,
  cards: [main],
  perk: own,
  health: ARMOR[slot].health,
  healthPerEnhance: 2,
  extras,
});

const tool = (
  itemClass: string,
  name: string,
  text: string,
  main: CardStack,
  own: Perk,
  ...extras: Extra[]
): Item => ({
  id: slug(name),
  name,
  slot: 'tool',
  itemClass,
  text,
  cards: [main],
  perk: own,
  health: 0,
  healthPerEnhance: 1,
  extras,
});

/** An item made by merging two others. Weapons bring their own cards instead of their class's. */
const evolved = (from: [string, string], item: Item, main = item.cards): Item => ({
  ...item,
  cards: main,
  from,
});

const ALL = { all: true };

const WEAPONS: Item[] = [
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

const ARMOR_ITEMS: Item[] = [
  armor(
    'helmet', 'Visor Helm', 'Shows you a little more than your eyes would.',
    cards(1, 'Focus Lens', 0, draw(1), block(2)),
    perk('Clear View', 'fightStart', [draw(1)]),
    cards(1, 'Zoom', 0, shock(4)),
    perk('Target Lock', 'turnStart', [shock(2)], 2),
  ),
  armor(
    'helmet', 'Antenna Helm', 'Picks up three stations and one warning.',
    cards(1, 'Good Signal', 1, draw(3)),
    perk('Five Bars', 'turnStart', [draw(2)], 3),
    cards(1, 'Broadcast', 1, weaken(4, ALL)),
    perk('Boosted', 'fightStart', [charge(1)]),
  ),
  armor(
    'helmet', 'Scout Hood', 'Soft, dark and very quiet.',
    cards(1, 'Lie Low', 0, block(4)),
    perk('Unseen', 'fightStart', [weaken(3, ALL)]),
    cards(1, 'Ambush', 1, damage(10)),
    perk('Slip Away', 'hurt', [block(3)]),
  ),
  armor(
    'helmet', 'Mirror Visor', 'They see themselves coming.',
    cards(1, 'Reflect', 1, block(4), thorns(1)),
    perk('Glare', 'hurt', [weaken(2, ALL)]),
    cards(1, 'Double Image', 1, echo(1)),
    perk('Polished', 'fightStart', [thorns(1)]),
  ),
  armor(
    'helmet', 'Static Crown', 'Heavy is the head, and so is the hair standing on end.',
    cards(1, 'Static', 0, shock(2, ALL)),
    perk('Crackle', 'turnEnd', [damage(1, ALL)]),
    cards(1, 'Thunderhead', 2, damage(9, ALL), shock(3, ALL)),
    perk('Built Up', 'turnStart', [charge(1)], 3),
  ),

  armor(
    'chest', 'Plated Vest', 'Four plates, eleven rivets, one previous owner.',
    cards(4, 'Brace', 1, block(5)),
    perk('Riveted', 'turnEnd', [block(1)]),
    cards(1, 'Bulwark', 2, block(13)),
    perk('Layered', 'fightStart', [keep(5)]),
  ),
  armor(
    'chest', 'Coil Harness', 'Push it and it pushes back.',
    cards(4, 'Recoil', 1, block(4), damage(2)),
    perk('Kickback', 'hurt', [damage(4)]),
    cards(1, 'Spring Back', 1, block(5), power(1)),
    perk('Tension', 'attack', [power(1)], 5),
  ),
  armor(
    'chest', 'Fiber Cloak', 'Light runs along every thread.',
    cards(3, 'Fold', 1, block(4), draw(1)),
    perk('Weave', 'support', [draw(1)], 3),
    cards(1, 'Wrap', 0, block(4)),
    perk('Insulated', 'turnStart', [cleanse(2)]),
  ),
  armor(
    'chest', 'Bark Plate', 'It grew into the shape of someone. Close enough.',
    cards(3, 'Harden', 1, block(6), heal(1)),
    perk('Sap', 'turnStart', [heal(2)], 2),
    cards(1, 'Overgrow', 2, block(10), heal(4)),
    perk('Rough Bark', 'fightStart', [thorns(2)]),
  ),
  armor(
    'chest', 'Thorn Mail', 'Hugs are out of the question.',
    cards(3, 'Bristle', 1, block(4), thorns(1)),
    perk('Needles', 'fightStart', [thorns(2)]),
    cards(1, 'Quills', 1, damage(4, ALL), poison(2, ALL)),
    perk('Regrow', 'hurt', [heal(1)]),
  ),
  armor(
    'chest', 'Battery Vest', 'Do not get it wet. Do not ask what happens.',
    cards(4, 'Bank Power', 1, block(5)),
    perk('Reserve', 'fightStart', [charge(2)]),
    cards(1, 'Discharge', 0, charge(1), damage(3)),
    perk('Trickle', 'turnStart', [charge(1)], 3),
  ),

  armor(
    'gauntlets', 'Grip Glove', 'Lets go when you do, and not before.',
    cards(1, 'Firm Grip', 1, block(4), damage(4)),
    perk('Hold On', 'fightStart', [keep(3)]),
    cards(1, 'Crush', 2, damage(14)),
    perk('Steady', 'attack', [block(5)], 4),
  ),
  armor(
    'gauntlets', 'Knuckle Guard', 'Four small opinions, delivered at once.',
    cards(1, 'Backhand', 1, damage(8)),
    perk('Hit Harder', 'fightStart', [power(1)]),
    cards(1, 'One Two', 1, damage(5, { times: 2 })),
    perk('Momentum', 'attack', [power(1)], 5),
  ),
  armor(
    'gauntlets', 'Wrist Coil', 'Warm on cold days. Too warm on others.',
    cards(1, 'Overcharge', 0, charge(1)),
    perk('Spare Loop', 'turnStart', [charge(1)], 4),
    cards(1, 'Zap', 0, damage(4)),
    perk('Hot Wires', 'attack', [burn(3)], 3),
  ),
  armor(
    'gauntlets', 'Spike Cuffs', 'For people who talk with their hands.',
    cards(1, 'Rake', 1, damage(3, { times: 3 })),
    perk('Catch', 'hurt', [thorns(1)]),
    cards(1, 'Impale', 2, damage(15, { pierce: true })),
    perk('Rusty Tips', 'attack', [poison(3)], 4),
  ),
  armor(
    'gauntlets', 'Relay Glove', 'The left one knows what the right one is doing.',
    cards(1, 'Hand Off', 0, damage(3), draw(1)),
    perk('Follow Up', 'attack', [draw(1)], 4),
    cards(1, 'Repeat That', 1, echo(1), draw(1)),
    perk('In Sync', 'support', [charge(1)], 4),
  ),

  armor(
    'boots', 'Ground Boots', 'Thick soles. Lightning finds someone else.',
    cards(1, 'Stand Firm', 1, block(8)),
    perk('Planted', 'turnEnd', [block(4)], 2),
    cards(1, 'Stomp', 1, damage(6, ALL)),
    perk('Rooted', 'fightStart', [keep(5)]),
  ),
  armor(
    'boots', 'Spring Boots', 'The first step is always further than you think.',
    cards(1, 'Leap', 0, draw(1), block(2)),
    perk('Bounce', 'turnStart', [draw(1)], 3),
    cards(1, 'Drop Kick', 1, damage(9)),
    perk('Running Start', 'fightStart', [charge(1)]),
  ),
  armor(
    'boots', 'Quiet Boots', 'Nobody has ever reviewed them, because nobody heard.',
    cards(1, 'Sidestep', 1, weaken(7)),
    perk('Soft Steps', 'turnStart', [weaken(2)], 2),
    cards(1, 'Sneak Attack', 1, damage(8, { pierce: true })),
    perk('Vanishing Act', 'beaten', [block(5)]),
  ),
  armor(
    'boots', 'Shadow Boots', 'They leave before you do.',
    cards(1, 'Vanish', 1, weaken(6), draw(1)),
    perk('Long Shadow', 'fightStart', [weaken(4, ALL)]),
    cards(1, 'Shadow Strike', 1, damage(6), poison(3)),
    perk('Umbra', 'support', [echo(1)], 5),
  ),
  armor(
    'boots', 'Magnet Boots', 'Walk on walls, if the walls are steel.',
    cards(1, 'Lock Down', 1, block(6), keep(2)),
    perk('Stuck Fast', 'hurt', [block(4)]),
    cards(1, 'Polarize', 1, shock(4, ALL)),
    perk('Steel Floor', 'turnEnd', [block(1)]),
  ),
  armor(
    'boots', 'Skid Boots', 'All speed, no brakes.',
    cards(1, 'Slide', 0, weaken(3)),
    perk('Black Ice', 'turnStart', [chill(2)], 2),
    cards(1, 'Slide Tackle', 1, damage(6), chill(3)),
    perk('Drift', 'support', [draw(1)], 3),
  ),
];

const TOOLS: Item[] = [
  tool(
    'Drones', 'Scout Drone', 'Flies ahead and comes back with bad news.',
    cards(1, 'Scan', 0, draw(2)),
    perk('Spotter', 'fightStart', [shock(3)]),
    cards(1, 'Dive', 1, damage(8)),
    perk('Wide Sweep', 'turnStart', [draw(2)], 4),
  ),
  tool(
    'Drones', 'Repair Drone', 'It cannot fix everything. It will try.',
    cards(1, 'Patch Up', 1, heal(6), cleanse(3)),
    perk('Maintenance', 'beaten', [heal(2)]),
    cards(1, 'Weld Plate', 1, block(8)),
    perk('Spare Parts', 'turnStart', [heal(2)], 3),
  ),
  tool(
    'Drones', 'Decoy Drone', 'Looks like you, if you squint.',
    cards(1, 'Decoy', 1, weaken(9)),
    perk('Distraction', 'turnStart', [weaken(3, ALL)], 3),
    cards(1, 'Fake Out', 0, block(4)),
    perk('Blown Cover', 'hurt', [damage(5)]),
  ),
  tool(
    'Drones', 'Ice Drone', 'Keeps drinks cold and enemies slow.',
    cards(1, 'Cold Shot', 0, damage(3), chill(3)),
    perk('Frost Trail', 'turnEnd', [chill(1, ALL)]),
    cards(1, 'Blizzard', 2, damage(8, ALL), chill(3, ALL)),
    perk('Brittle', 'attack', [damage(4, { pierce: true })], 3),
  ),
  tool(
    'Drones', 'Spark Drone', 'Tiny, loud and completely loyal.',
    cards(1, 'Buzz', 0, damage(5)),
    perk('Wingman', 'turnEnd', [damage(2)]),
    cards(1, 'Strafe', 1, damage(3, { all: true, times: 2 })),
    perk('Overclock', 'turnStart', [power(1)], 4),
  ),
  tool(
    'Shields', 'Pulse Shield', 'Blocks on the beat.',
    cards(1, 'Pulse', 1, block(7), damage(3)),
    perk('Shockwave', 'support', [damage(4, ALL)], 3),
    cards(1, 'Pulse Wave', 2, block(8), damage(8, ALL)),
    perk('Rhythm', 'turnStart', [block(1)]),
  ),
  tool(
    'Shields', 'Wall Panel', 'Part of a wall. The best part.',
    cards(1, 'Wall Up', 2, block(15)),
    perk('Load Bearing', 'fightStart', [keep(6)]),
    cards(1, 'Push Back', 1, block(5), damage(5)),
    perk('Reinforced', 'turnStart', [block(5)], 3),
  ),
  tool(
    'Shields', 'Bubble Field', 'Pops for others. Never for you.',
    cards(1, 'Bubble', 1, block(6), cleanse(3)),
    perk('Film', 'fightStart', [block(6)]),
    cards(1, 'Pop', 1, damage(6, ALL)),
    perk('Soap', 'turnStart', [cleanse(2)]),
  ),
  tool(
    'Shields', 'Coolant Tank', 'Drink responsibly. Actually, do not drink it.',
    cards(1, 'Vent Coolant', 1, chill(4), block(5)),
    perk('Leak', 'turnEnd', [chill(2, ALL)], 2),
    cards(1, 'Flash Freeze', 2, chill(8)),
    perk('Cool Head', 'turnStart', [charge(1)], 3),
  ),
  tool(
    'Shields', 'Mirror Shield', 'Returns everything to its sender.',
    cards(1, 'Deflect', 1, block(6), thorns(1)),
    perk('Return to Sender', 'hurt', [damage(4, ALL)]),
    cards(1, 'Flash', 1, weaken(5, ALL)),
    perk('Second Glance', 'support', [echo(1)], 5),
  ),
  tool(
    'Scanners', 'Wall Scanner', 'Finds studs, pipes and weak spots.',
    cards(1, 'Find Weak Spot', 1, damage(9, { pierce: true })),
    perk('Stud Finder', 'turnStart', [shock(3)], 2),
    cards(1, 'X-Ray', 0, draw(1), shock(2)),
    perk('Structural', 'attack', [damage(8, { pierce: true })], 4),
  ),
  tool(
    'Scanners', 'Loot Finder', 'Beeps at anything shiny, including you.',
    cards(1, 'Dig Around', 0, draw(1), charge(1)),
    perk('Lucky Find', 'beaten', [draw(1), charge(1)]),
    cards(1, 'Toss Junk', 0, damage(5)),
    perk('Deep Pockets', 'fightStart', [draw(1)]),
  ),
  tool(
    'Scanners', 'Key Reader', 'Every lock has a rhythm.',
    cards(1, 'Read Pattern', 1, draw(2), block(4)),
    perk('Cracked It', 'turnStart', [echo(1)], 4),
    cards(1, 'Unlock', 1, damage(6), draw(1)),
    perk('Password', 'fightStart', [power(1)]),
  ),
  tool(
    'Scanners', 'Echo Scanner', 'Ask a question. Hear it twice.',
    cards(1, 'Ping', 0, draw(2), block(2)),
    perk('Echo Chamber', 'attack', [echo(1)], 5),
    cards(1, 'Resonate', 1, echo(1), block(3)),
    perk('Reverb', 'turnEnd', [damage(2, ALL)], 2),
  ),
  tool(
    'Scanners', 'Heat Scanner', 'Warmer. Warmer. Too warm.',
    cards(1, 'Hot Spot', 1, burn(6), draw(1)),
    perk('Thermal View', 'turnStart', [burn(2)]),
    cards(1, 'Flashover', 2, burn(8, ALL)),
    perk('Feed the Fire', 'support', [burn(3, ALL)], 3),
  ),
  tool(
    'Traps', 'Snare Mine', 'Leave it where they will be in a second.',
    cards(1, 'Snare', 1, damage(6), weaken(4)),
    perk('Welcome Mat', 'fightStart', [damage(4, ALL)]),
    cards(1, 'Cluster', 2, damage(4, { all: true, times: 3 })),
    perk('Dig In', 'turnEnd', [block(1)]),
  ),
  tool(
    'Traps', 'Shock Tile', 'One loose tile in a very long floor.',
    cards(1, 'Shock Tile', 1, damage(5, ALL), shock(2, ALL)),
    perk('Live Floor', 'turnEnd', [damage(3, ALL)], 2),
    cards(1, 'Overload Tile', 2, damage(13, ALL)),
    perk('Numb', 'fightStart', [weaken(3, ALL)]),
  ),
  tool(
    'Traps', 'Foam Canister', 'Expands to fill any argument.',
    cards(1, 'Foam', 1, block(5), weaken(4)),
    perk('Sticky', 'turnStart', [weaken(2)], 2),
    cards(1, 'Fill the Room', 2, block(5), weaken(5, ALL)),
    perk('Padding', 'hurt', [block(4)]),
  ),
  tool(
    'Traps', 'Seed Trap', 'Just add enemy.',
    cards(1, 'Sprout', 1, poison(5)),
    perk('Spores', 'beaten', [poison(3, ALL)]),
    cards(1, 'Vines', 1, poison(3), weaken(4)),
    perk('Fertile', 'turnStart', [poison(1, ALL)], 2),
  ),
  tool(
    'Traps', 'Ice Trap', 'Looks like floor. Is not floor.',
    cards(1, 'Frozen Floor', 1, chill(5)),
    perk('Cold Start', 'fightStart', [chill(3, ALL)]),
    cards(1, 'Icicle', 1, damage(5), chill(3)),
    perk('Shatter', 'attack', [damage(7)], 4),
  ),
  tool(
    'Traps', 'Tripwire', 'Thin, patient, attached to something loud.',
    cards(1, 'Trip', 1, shock(3), weaken(4)),
    perk('Caught', 'fightStart', [shock(3, ALL)]),
    cards(1, 'Snap', 1, damage(9)),
    perk('Alarm', 'hurt', [draw(1)]),
  ),
  tool(
    'Clocks', 'Lag Spike', 'Everything is fine. It is just taking a moment.',
    cards(1, 'Lag', 1, delay(2), damage(4)),
    perk('Buffering', 'fightStart', [delay(1)]),
    cards(1, 'Time Out', 2, delay(3), chill(4)),
    perk('Packet Delay', 'turnStart', [weaken(3)], 2),
  ),
  tool(
    'Clocks', 'Interrupt Switch', 'Excuse me. Excuse me. Excuse me.',
    cards(1, 'Interrupt', 1, rush(1), block(3)),
    perk('High Priority', 'fightStart', [rush(1)]),
    cards(1, 'Cut In', 0, rush(1)),
    perk('Do Not Disturb', 'turnStart', [block(4)], 3),
  ),
  tool(
    'Clocks', 'Task Scheduler', 'It has you down for 3:15. Do not be late.',
    cards(1, 'Reschedule', 1, delay(1), draw(1)),
    perk('Time Slot', 'support', [charge(1)], 5),
    cards(1, 'Move Up', 2, rush(2), draw(1)),
    perk('Deadline', 'beaten', [rush(1)]),
  ),
];

/** Each is made by merging the two items named first. They never turn up as loot. */
const EVOLVED: Item[] = [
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

export const ITEM_LIST: Item[] = [...WEAPONS, ...ARMOR_ITEMS, ...TOOLS, ...EVOLVED];
