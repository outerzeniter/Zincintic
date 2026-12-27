import type { CircuitId } from '../../world/circuits.ts';
import type { Enemy, Move } from '../enemies.ts';
import type { EnemyType } from '../enemyTypes.ts';
import type { RoleId } from '../roles.ts';

function boss(
  id: string,
  name: string,
  role: RoleId,
  type: EnemyType,
  health: number,
  moves: Move[],
  rage: Move[],
): Enemy {
  return { id, name, role, type, health, moves, rage, rank: 'boss' };
}

/**
 * The bosses that can wait at the end of each Circuit. The visit decides which one it is. To add one,
 * add a line here and draw it in src/art/enemies/bosses.ts.
 * The last list is what a boss does once it is down to half its health.
 */
export const BOSSES: Record<CircuitId, Enemy[]> = {
  starter: [
    boss(
      'firewall', 'The Firewall', 'melee', 'machine', 80,
      [
        { name: 'Packet slam', damage: 18 },
        { name: 'Deny access', damage: 12, block: 10, area: 'row', from: 'far' },
        { name: 'Port scan', damage: 16, area: 'line', from: 'far' },
      ],
      [
        { name: 'Lockdown', damage: 20, area: 'room' },
        { name: 'Close ports', damage: 16, area: 'ring', from: 'far' },
        { name: 'Harden', block: 10, gains: { thorns: 2 } },
      ],
    ),
    boss(
      'mainboard', 'The Mainboard', 'melee', 'machine', 84,
      [
        { name: 'Route power', block: 8, gains: { power: 1 } },
        { name: 'Bus slam', damage: 16, reach: 2 },
        { name: 'Live traces', damage: 14, inflicts: { shock: 2 }, area: 'checkers', from: 'far' },
      ],
      [
        { name: 'Overclock', damage: 6, times: 3, reach: 2 },
        { name: 'Live traces', damage: 17, inflicts: { shock: 2 }, area: 'checkers', from: 'far' },
        { name: 'Reroute', block: 10, heal: 4 },
      ],
    ),
    boss(
      'surge-titan', 'Surge Titan', 'ranged', 'volt', 74,
      [
        { name: 'Charge up', block: 8, gains: { power: 1 } },
        { name: 'Thunderclap', damage: 18, area: 'ring' },
        { name: 'Arc storm', damage: 13, area: 'row' },
      ],
      [
        { name: 'Chain lightning', damage: 5, times: 3, area: 'cross' },
        { name: 'Thunderclap', damage: 21, area: 'ring' },
        { name: 'Ground out', block: 10, drains: 1, area: 'square' },
      ],
    ),
    boss(
      'compiler', 'The Compiler', 'ranged', 'machine', 70,
      [
        { name: 'Compile', summons: 'packet-sniffer', block: 6 },
        { name: 'Syntax error', damage: 11, drains: 1 },
        { name: 'Build failed', damage: 18, area: 'square' },
      ],
      [
        { name: 'Link error', damage: 18, area: 'checkers' },
        { name: 'Recompile', summons: 'voltage-spike', heal: 6 },
        { name: 'Fatal error', damage: 22, area: 'line' },
      ],
    ),
    boss(
      'furnace-core', 'Furnace Core', 'melee', 'thermal', 82,
      [
        { name: 'Slag slam', damage: 15, reach: 2 },
        { name: 'Eject cell', drops: 'fuel-cell', block: 7 },
        { name: 'Heat wave', damage: 15, area: 'ring', from: 'far' },
      ],
      [
        { name: 'Core breach', damage: 14, inflicts: { burn: 3 }, area: 'square', from: 'far' },
        { name: 'Eject cell', drops: 'fuel-cell', block: 7 },
        { name: 'Afterburner', leaps: true, damage: 15, area: 'line', from: 'far' },
      ],
    ),
    boss(
      'grid-tyrant', 'Grid Tyrant', 'ranged', 'volt', 76,
      [
        { name: 'Pull the plug', damage: 8, pulls: 3, area: 'line' },
        { name: 'Power grid', damage: 16, area: 'checkers' },
        { name: 'Transformer', block: 9, heal: 3 },
      ],
      [
        { name: 'Brownout', damage: 13, breaks: true, drains: 1, area: 'square' },
        { name: 'Power grid', damage: 19, area: 'checkers' },
        { name: 'Transformer', block: 11 },
      ],
    ),
  ],
  coolant: [
    boss(
      'absolute-zero', 'Absolute Zero', 'melee', 'cryo', 100,
      [
        { name: 'Cold front', damage: 24, area: 'row', from: 'far' },
        { name: 'Ice wall', block: 14, heal: 4 },
        { name: 'Shatter', damage: 24, reach: 2 },
      ],
      [
        { name: 'Zero kelvin', damage: 28, area: 'room' },
        { name: 'Ice wall', block: 14 },
        { name: 'Black ice', damage: 22, inflicts: { chill: 4 }, area: 'checkers', from: 'far' },
      ],
    ),
    boss(
      'glacier-engine', 'Glacier Engine', 'melee', 'cryo', 108,
      [
        { name: 'Grind', damage: 9, times: 2, reach: 2 },
        { name: 'Pack ice', block: 14 },
        { name: 'Ice sheet', damage: 21, area: 'line', from: 'far' },
      ],
      [
        { name: 'Avalanche', damage: 9, times: 3, area: 'cross', from: 'far' },
        { name: 'Plow', pulls: -2, damage: 16, reach: 2 },
        { name: 'Pack ice', block: 16, gains: { thorns: 3 } },
      ],
    ),
    boss(
      'chiller-prime', 'Chiller Prime', 'ranged', 'cryo', 92,
      [
        { name: 'Vent frost', damage: 14, inflicts: { chill: 3 }, area: 'square' },
        { name: 'Send tank', drops: 'coolant-tank', block: 10 },
        { name: 'Cold ring', damage: 23, area: 'ring' },
      ],
      [
        { name: 'Deep cold', inflicts: { chill: 7 }, damage: 10, area: 'cross' },
        { name: 'Send vat', drops: 'coolant-vat', block: 10 },
        { name: 'Cold ring', damage: 26, area: 'ring' },
      ],
    ),
    boss(
      'pipe-hydra', 'Pipe Hydra', 'ranged', 'volt', 96,
      [
        { name: 'Three jets', damage: 7, times: 3, area: 'row' },
        { name: 'Regrow', heal: 8, block: 8 },
        { name: 'Water main', damage: 22, area: 'line' },
      ],
      [
        { name: 'Five jets', damage: 6, times: 5, area: 'cross' },
        { name: 'New head', summons: 'cryo-nanite', heal: 4 },
        { name: 'Flood', damage: 21, area: 'checkers' },
      ],
    ),
    boss(
      'pump-leviathan', 'Pump Leviathan', 'melee', 'machine', 106,
      [
        { name: 'Intake', damage: 10, pulls: 3, area: 'room' },
        { name: 'Crush', damage: 24 },
        { name: 'Pressurize', block: 12, gains: { power: 1 } },
      ],
      [
        { name: 'Burst main', damage: 18, breaks: true, reach: 2 },
        { name: 'Undertow', damage: 12, pulls: 3, area: 'room' },
        { name: 'Pressurize', block: 14 },
      ],
    ),
    boss(
      'permafrost', 'Permafrost', 'melee', 'cryo', 102,
      [
        { name: 'Freeze over', block: 13, gains: { thorns: 2 } },
        { name: 'Cracks', damage: 22, area: 'checkers', from: 'far' },
        { name: 'Ice fist', damage: 22, reach: 2 },
      ],
      [
        { name: 'Thaw', damage: 13, inflicts: { rust: 4, chill: 3 }, area: 'square', from: 'far' },
        { name: 'Ice fist', damage: 26, reach: 2 },
        { name: 'Calve', summons: 'cryo-nanite', block: 12 },
      ],
    ),
  ],
  garden: [
    boss(
      'root-process', 'The Root Process', 'melee', 'toxic', 100,
      [
        { name: 'Fork', damage: 18, heal: 4, area: 'line', from: 'far' },
        { name: 'Hijack thread', damage: 21, area: 'row', from: 'far' },
        { name: 'Root access', heal: 6, block: 10 },
      ],
      [
        { name: 'Kill all', damage: 23, area: 'room' },
        { name: 'Fork bomb', summons: 'wire-stripper', block: 10 },
        { name: 'Strangle', damage: 24, reach: 2 },
      ],
    ),
    boss(
      'worm-queen', 'Worm Queen', 'melee', 'toxic', 94,
      [
        { name: 'Spawn worm', summons: 'rust-mite', block: 8 },
        { name: 'Burrow', leaps: true, damage: 15, area: 'cross', from: 'far' },
        { name: 'Swallow', damage: 21 },
      ],
      [
        { name: 'Swarm', damage: 5, times: 4, area: 'cross', from: 'far' },
        { name: 'Spawn worm', summons: 'rust-mite', heal: 5 },
        { name: 'Swallow', damage: 25, reach: 2 },
      ],
    ),
    boss(
      'botnet-mind', 'Botnet Mind', 'ranged', 'machine', 92,
      [
        { name: 'Recruit', summons: 'malware-pod', block: 9 },
        { name: 'Flood requests', damage: 6, times: 3, area: 'cross' },
        { name: 'Blacklist', damage: 20, area: 'ring' },
      ],
      [
        { name: 'Total outage', damage: 18, drains: 1, area: 'checkers' },
        { name: 'Blacklist', damage: 23, area: 'ring' },
        { name: 'Failover', heal: 8, block: 10 },
      ],
    ),
    boss(
      'thorn-kernel', 'Thorn Kernel', 'melee', 'toxic', 98,
      [
        { name: 'Grow spikes', block: 9, gains: { thorns: 3 } },
        { name: 'Bramble whip', damage: 14, pulls: 2, area: 'line', from: 'far' },
        { name: 'Impale', damage: 23 },
      ],
      [
        { name: 'Briar field', damage: 19, inflicts: { poison: 2 }, area: 'checkers', from: 'far' },
        { name: 'Plant hedge', drops: 'thorn-hedge', block: 12 },
        { name: 'Impale', damage: 26, reach: 2 },
      ],
    ),
    boss(
      'mold-server', 'Mold Server', 'ranged', 'toxic', 98,
      [
        { name: 'Spore cloud', damage: 10, inflicts: { poison: 3 }, area: 'square' },
        { name: 'Drop pod', drops: 'spore-pod', block: 9 },
        { name: 'Rot', damage: 17, inflicts: { rust: 3 }, area: 'row' },
      ],
      [
        { name: 'Overgrowth', heal: 7, block: 9 },
        { name: 'Spore ring', damage: 22, inflicts: { poison: 2 }, area: 'ring' },
        { name: 'Drop pod', drops: 'spore-pod', damage: 14, area: 'cross' },
      ],
    ),
    boss(
      'ransom-bloom', 'Ransom Bloom', 'ranged', 'thermal', 92,
      [
        { name: 'Encrypt', drains: 1, damage: 10, area: 'square' },
        { name: 'Close petals', block: 13 },
        { name: 'Ransom note', damage: 20, area: 'checkers' },
      ],
      [
        { name: 'Time runs out', damage: 17, breaks: true, area: 'square' },
        { name: 'Close petals', block: 12, gains: { power: 1 } },
        { name: 'Wildfire', damage: 14, inflicts: { burn: 3 }, area: 'row' },
      ],
    ),
  ],
  dark: [
    boss(
      'null-pointer', 'Null Pointer', 'melee', 'void', 140,
      [
        { name: 'Erase', damage: 24 },
        { name: 'Undefined', block: 14, heal: 5 },
        { name: 'Segfault', damage: 26, area: 'row', from: 'far' },
      ],
      [
        { name: 'Dereference', damage: 29, area: 'room' },
        { name: 'Undefined', block: 15 },
        { name: 'Out of bounds', damage: 29, area: 'ring', from: 'far' },
      ],
    ),
    boss(
      'event-horizon', 'Event Horizon', 'melee', 'void', 146,
      [
        { name: 'Drag in', damage: 12, pulls: 3, area: 'room' },
        { name: 'Tidal force', damage: 27 },
        { name: 'Bend light', block: 15 },
      ],
      [
        { name: 'Collapse', damage: 13, times: 2, reach: 2 },
        { name: 'Leave a well', drops: 'gravity-well', block: 13 },
        { name: 'Drag in', damage: 14, pulls: 3, area: 'room' },
      ],
    ),
    boss(
      'kernel-wraith', 'Kernel Wraith', 'melee', 'void', 132,
      [
        { name: 'Blink', leaps: true, block: 12 },
        { name: 'Panic slash', damage: 12, times: 2, reach: 2 },
        { name: 'Core dump', damage: 23, area: 'line', from: 'far' },
      ],
      [
        { name: 'Haunt', leaps: true, damage: 18, drains: 1, area: 'cross', from: 'far' },
        { name: 'Panic slash', damage: 10, times: 3, reach: 2 },
        { name: 'Phase out', block: 16 },
      ],
    ),
    boss(
      'infinite-loop', 'Infinite Loop', 'ranged', 'volt', 134,
      [
        { name: 'Iterate', damage: 6, times: 3, gains: { power: 1 }, area: 'cross' },
        { name: 'Continue', block: 14 },
        { name: 'Go around', damage: 26, area: 'ring' },
      ],
      [
        { name: 'No exit', damage: 28, area: 'ring' },
        { name: 'Iterate', damage: 6, times: 4, area: 'cross' },
        { name: 'Continue', block: 14, heal: 5 },
      ],
    ),
    boss(
      'dark-fiber', 'Dark Fiber', 'ranged', 'thermal', 132,
      [
        { name: 'Burnout beam', damage: 23, inflicts: { burn: 2 }, area: 'line' },
        { name: 'Cut the line', breaks: true, damage: 15, area: 'row' },
        { name: 'Go dark', block: 14, inflicts: { weaken: 3 }, area: 'room' },
      ],
      [
        { name: 'Full spectrum', damage: 25, area: 'checkers' },
        { name: 'Cut the line', breaks: true, damage: 19, area: 'cross' },
        { name: 'Go dark', block: 14 },
      ],
    ),
    boss(
      'garbage-collector', 'Garbage Collector', 'melee', 'machine', 146,
      [
        { name: 'Mark', inflicts: { shock: 4, rust: 3 }, block: 10, area: 'room' },
        { name: 'Sweep', damage: 25, reach: 2 },
        { name: 'Compact', damage: 22, pulls: 2, area: 'row', from: 'far' },
      ],
      [
        { name: 'Take out the trash', summons: 'ghost-process', block: 12 },
        { name: 'Sweep', damage: 28, reach: 2 },
        { name: 'Shred', damage: 8, times: 3, area: 'cross', from: 'far' },
      ],
    ),
  ],
};
