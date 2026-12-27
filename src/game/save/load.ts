// Reads a stored save, including ones written by older versions of the game.

import type { Upgrades } from '../items/items.ts';
import { snapMinutes } from '../study/duration.ts';
import { classById } from '../world/classes.ts';
import { type Door, NEW_SAVE, pausesFor, type Save, SECTION_PAGES, type Session } from './save.ts';

const MINUTE = 60_000;

/** Cogs were called parts before version 1.3. */
type WithParts = { parts?: number };

/** Fills in anything added to the game since the save was written. */
export function loadSave(stored: string): Save {
  const { parts, ...save } = JSON.parse(stored) as Partial<Save> & WithParts;
  if (save.version !== NEW_SAVE.version) return NEW_SAVE;
  const items = Object.fromEntries(
    Object.entries(save.items ?? NEW_SAVE.items).map(([id, owned]) => [id, readUpgrades(owned)]),
  );
  return {
    ...NEW_SAVE,
    ...save,
    cogs: save.cogs ?? parts ?? NEW_SAVE.cogs,
    items,
    session: save.session ? readSession(save.session) : null,
    pulse: save.pulse ? { ...save.pulse, minutes: snapMinutes(save.pulse.minutes) } : null,
    door: readDoor(save.door ?? NEW_SAVE.door),
    beaten: (save.beaten ?? []).map((id) => RENAMED_ENEMIES[id] ?? id),
    progress: { ...NEW_SAVE.progress, ...save.progress },
    // Whoever played before this was added has seen them all.
    visited: save.visited ?? [...SECTION_PAGES],
    settings: { ...NEW_SAVE.settings, ...save.settings },
  };
}

/** Sessions started before pauses were added only have a start and an end. */
function readSession(session: Session): Session {
  const minutes = session.minutes ?? Math.round((session.endsAt - session.startedAt) / MINUTE);
  return {
    ...session,
    minutes,
    pausedAt: session.pausedAt ?? null,
    pausesLeft: session.pausesLeft ?? pausesFor(minutes),
  };
}

function readDoor(door: Door): Door {
  if (door.state === 'open') {
    const { from } = classById(door.class);
    return { ...door, seed: door.seed ?? 0, minutes: door.minutes ?? from, eased: door.eased ?? 0 };
  }
  if (door.state === 'cleared') {
    const { parts, ...reward } = door.reward as typeof door.reward & WithParts;
    return { ...door, reward: { ...reward, cogs: reward.cogs ?? parts ?? 0, materials: reward.materials ?? {} } };
  }
  return door;
}

/** Enemies had other names in early versions. */
const RENAMED_ENEMIES: Record<string, string> = {
  sentry: 'sentry-node',
  'spark-bug': 'voltage-spike',
  'wire-rat': 'packet-sniffer',
  'patrol-drone': 'laser-drone',
  welder: 'arc-welder',
  gatekeeper: 'firewall',
  'fuse-imp': 'blown-fuse',
  'scrap-hound': 'watchdog',
  'mag-crab': 'magnetron',
  'frost-mite': 'cryo-nanite',
  'coolant-leech': 'heat-sink',
  'cryo-golem': 'cryo-mainframe',
  'slush-slime': 'coolant-spill',
  'pipe-eel': 'live-conduit',
  'steam-wraith': 'thermal-exhaust',
  'vine-crawler': 'wire-stripper',
  'spore-pod': 'malware-pod',
  'moss-hulk': 'corroded-server',
  'thorn-beetle': 'pin-crusher',
  'pollen-moth': 'spam-relay',
  'compost-heap': 'memory-dump',
  shade: 'ghost-process',
  lurker: 'sleeper-daemon',
  'dim-turret': 'stealth-turret',
  null: 'null-pointer',
  'static-bat': 'signal-jammer',
  'false-chest': 'faulty-storage',
};

/** Items used to have a plain level from 1 to 3. Levels 2 and 3 both came with an extra card. */
function readUpgrades(owned: Upgrades | number): Upgrades {
  if (typeof owned !== 'number') return owned;
  return { enhanced: Math.max(0, owned - 2), added: owned > 1 ? 1 : 0 };
}
