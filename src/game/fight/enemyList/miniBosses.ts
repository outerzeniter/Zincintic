import type { CircuitId } from '../../world/circuits.ts';
import type { Enemy, Move } from '../enemies.ts';
import { COOLANT } from './coolant.ts';
import { DARK } from './dark.ts';
import { GARDEN } from './garden.ts';
import { STARTER } from './starter.ts';

const MORE_HEALTH = 1.2;

/** An ordinary enemy, grown up: more health, and one more move that it opens with. */
function enhanced(base: string, id: string, name: string, first: Move): Enemy {
  const enemy = [...STARTER, ...COOLANT, ...GARDEN, ...DARK].find((other) => other.id === base)!;
  return {
    ...enemy,
    id,
    name,
    health: Math.round(enemy.health * MORE_HEALTH),
    moves: [first, ...enemy.moves],
    rank: 'mini',
    enhances: base,
  };
}

/**
 * The mini-bosses of each Circuit. The visit decides which one turns up. An enhanced enemy gets its
 * picture from the plain one. The others are drawn in src/art/enemies/bosses.ts.
 */
export const MINI_BOSSES: Record<CircuitId, Enemy[]> = {
  starter: [
    enhanced('watchdog', 'alpha-watchdog', 'Alpha Watchdog', { name: 'Pounce', leaps: true, block: 8 }),
    enhanced('arc-welder', 'master-welder', 'Master Welder', {
      name: 'Weld line', damage: 14, inflicts: { burn: 2 }, area: 'line', from: 'far',
    }),
    enhanced('laser-drone', 'prism-drone', 'Prism Drone', { name: 'Split beam', damage: 13, area: 'checkers' }),
    {
      id: 'relay-knight', name: 'Relay Knight', role: 'melee', type: 'volt', health: 50, rank: 'mini',
      moves: [
        { name: 'Shield up', block: 9, gains: { thorns: 1 } },
        { name: 'Lance', damage: 15, area: 'line', from: 'far' },
        { name: 'Double strike', damage: 8, times: 2, reach: 2 },
      ],
    },
    {
      id: 'battery-ogre', name: 'Battery Ogre', role: 'melee', type: 'machine', health: 58, rank: 'mini',
      moves: [
        { name: 'Drain cells', damage: 7, drains: 1, reach: 2 },
        { name: 'Recharge', heal: 5, block: 6 },
        { name: 'Stomp', damage: 17, area: 'ring', from: 'far' },
      ],
    },
  ],
  coolant: [
    enhanced('cryo-mainframe', 'cryo-mainframe-x', 'Cryo Mainframe X', {
      name: 'Cold ring', damage: 18, area: 'ring', from: 'far',
    }),
    enhanced('ice-auger', 'glacier-auger', 'Glacier Auger', { name: 'Core drill', damage: 7, times: 2, breaks: true, reach: 2 }),
    enhanced('crane-magnet', 'gantry-magnet', 'Gantry Magnet', { name: 'Sweep the yard', damage: 12, pulls: 3, area: 'row', from: 'far' }),
    {
      id: 'frost-sentinel', name: 'Frost Sentinel', role: 'ranged', type: 'cryo', health: 72, rank: 'mini',
      moves: [
        { name: 'Ice shards', damage: 6, times: 3, area: 'cross' },
        { name: 'Glaze', block: 12, gains: { thorns: 2 } },
        { name: 'Cold snap', damage: 19, area: 'checkers' },
      ],
    },
    {
      id: 'slush-king', name: 'Slush King', role: 'melee', type: 'cryo', health: 80, rank: 'mini',
      moves: [
        { name: 'Split', summons: 'cryo-nanite', block: 8 },
        { name: 'Belly flop', damage: 18, reach: 2 },
        { name: 'Slush wave', damage: 13, inflicts: { chill: 3 }, area: 'row', from: 'far' },
      ],
    },
  ],
  garden: [
    enhanced('corroded-server', 'corroded-cluster', 'Corroded Cluster', {
      name: 'Rust storm', damage: 12, inflicts: { rust: 3 }, area: 'checkers', from: 'far',
    }),
    enhanced('grapple-vine', 'strangler-vine', 'Strangler Vine', { name: 'Tangle', damage: 9, pulls: 3, area: 'line', from: 'far' }),
    enhanced('rust-mite', 'rust-mother', 'Rust Mother', { name: 'Hatch', summons: 'rust-mite', block: 9 }),
    {
      id: 'spore-tank', name: 'Spore Tank', role: 'ranged', type: 'artillery', health: 66, rank: 'mini',
      moves: [
        { name: 'Load pod', drops: 'spore-pod', block: 8 },
        { name: 'Shell', damage: 18, area: 'ring' },
        { name: 'Direct hit', damage: 15, inflicts: { poison: 2 } },
      ],
    },
    {
      id: 'hive-router', name: 'Hive Router', role: 'ranged', type: 'machine', health: 68, rank: 'mini',
      moves: [
        { name: 'Wake the hive', summons: 'wire-stripper', block: 7 },
        { name: 'Sting', damage: 5, times: 3, inflicts: { poison: 1 }, area: 'cross' },
        { name: 'Broadcast', damage: 17, area: 'row' },
      ],
    },
  ],
  dark: [
    enhanced('rift-stalker', 'rift-alpha', 'Rift Alpha', { name: 'Open rift', damage: 20, area: 'checkers', from: 'far' }),
    enhanced('blackout-unit', 'blackout-prime', 'Blackout Prime', { name: 'Kill the lights', damage: 13, breaks: true, reach: 2 }),
    enhanced('stealth-turret', 'phantom-battery', 'Phantom Battery', { name: 'Salvo', damage: 7, times: 3, area: 'cross' }),
    {
      id: 'void-knight', name: 'Void Knight', role: 'melee', type: 'void', health: 92, rank: 'mini',
      moves: [
        { name: 'Step through', leaps: true, block: 12 },
        { name: 'Cleave', damage: 23, reach: 2 },
        { name: 'Null wave', damage: 20, area: 'ring', from: 'far' },
      ],
    },
    {
      id: 'glitch-twin', name: 'Glitch Twin', role: 'ranged', type: 'void', health: 86, rank: 'mini',
      moves: [
        { name: 'Copy', summons: 'ghost-process', block: 9 },
        { name: 'Double vision', damage: 10, times: 2, area: 'row' },
        { name: 'Desync', damage: 15, drains: 1, area: 'square' },
      ],
    },
  ],
};
