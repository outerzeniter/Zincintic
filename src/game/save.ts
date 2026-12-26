import { type ItemId, type OwnedItems, nextLevel, STARTING_ITEMS } from './items.ts';

export type Session = { startedAt: number; endsAt: number };

/**
 * locked: the next door needs a study session.
 * open: a session was finished and the fight behind the door hasn't been won yet.
 * cleared: the fight is won and the player can upgrade before moving on.
 */
export type Door = 'locked' | 'open' | 'cleared';

export type Save = {
  version: 1;
  /** The room behind the current door, starting at 1. */
  room: number;
  door: Door;
  session: Session | null;
  parts: number;
  items: OwnedItems;
  /** Ids of the apps to block while studying. */
  blockedApps: string[];
  studiedMinutes: number;
};

export type Action =
  | { type: 'startSession'; now: number; minutes: number }
  | { type: 'checkTimer'; now: number }
  | { type: 'stopEarly' }
  | { type: 'winFight'; parts: number }
  | { type: 'upgrade'; item: ItemId }
  | { type: 'nextRoom' }
  | { type: 'setBlockedApps'; ids: string[] };

export const NEW_SAVE: Save = {
  version: 1,
  room: 1,
  door: 'locked',
  session: null,
  parts: 0,
  items: STARTING_ITEMS,
  blockedApps: [],
  studiedMinutes: 0,
};

const MINUTE = 60_000;

/** The only way the save changes. Actions that don't fit the current state do nothing. */
export function update(save: Save, action: Action): Save {
  switch (action.type) {
    case 'startSession': {
      if (save.door !== 'locked' || save.session) return save;
      const session = { startedAt: action.now, endsAt: action.now + action.minutes * MINUTE };
      return { ...save, session };
    }
    case 'checkTimer': {
      const { session } = save;
      if (!session || action.now < session.endsAt) return save;
      const minutes = Math.round((session.endsAt - session.startedAt) / MINUTE);
      return {
        ...save,
        session: null,
        door: 'open',
        studiedMinutes: save.studiedMinutes + minutes,
      };
    }
    case 'stopEarly':
      return save.session ? { ...save, session: null } : save;
    case 'winFight':
      if (save.door !== 'open') return save;
      return { ...save, door: 'cleared', parts: save.parts + action.parts };
    case 'upgrade': {
      const level = save.items[action.item];
      const next = nextLevel(action.item, level);
      if (save.door !== 'cleared' || !next || save.parts < next.cost) return save;
      return {
        ...save,
        parts: save.parts - next.cost,
        items: { ...save.items, [action.item]: level + 1 },
      };
    }
    case 'nextRoom':
      if (save.door !== 'cleared') return save;
      return { ...save, door: 'locked', room: save.room + 1 };
    case 'setBlockedApps':
      return { ...save, blockedApps: action.ids };
  }
}
