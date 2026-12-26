import { bountiesFor } from './bounties.ts';
import { type BreakStyle, breakMinutes } from './breaks.ts';
import { CIRCUITS, circuitById, type CircuitId, openableRooms } from './circuits.ts';
import { type ClassId, classFor, easierClass } from './classes.ts';
import { dayOf } from './dates.ts';
import { ENEMIES } from './enemies.ts';
import {
  type ItemId,
  ITEMS,
  type Loadout,
  nextLevel,
  type OwnedItems,
  STARTING_ITEMS,
  STARTING_LOADOUT,
} from './items.ts';
import { suggestOrder, type Task } from './navigator.ts';
import type { Reward } from './rewards.ts';
import type { LogEntry } from './studyLog.ts';

export type Session = { startedAt: number; endsAt: number };

/** Several sessions in a row, with a room to fight in after each. */
export type PulseRun = { minutes: number; total: number; done: number };

/**
 * locked: the next door needs a study session.
 * open: a session was finished and the fight behind the door hasn't been won yet.
 * cleared: the fight is won and the player can collect what it left behind.
 */
export type Door =
  | { state: 'locked' }
  | { state: 'open'; class: ClassId }
  | { state: 'cleared'; reward: Reward };

export type Progress = { cleared: number[]; laps: number };

export type Save = {
  version: 2;
  circuit: CircuitId;
  /** The room being studied for, counting from 0. */
  room: number;
  progress: Record<CircuitId, Progress>;
  door: Door;
  session: Session | null;
  pulse: PulseRun | null;
  breakStyle: BreakStyle;
  /** Length of a fixed break, in minutes. */
  fixedBreak: number;
  breakEndsAt: number | null;

  parts: number;
  items: OwnedItems;
  loadout: Loadout;
  creatures: string[];
  /** Ids of the enemies beaten at least once. */
  beaten: string[];

  subjects: string[];
  subject: string | null;
  tasks: Task[];
  /** The task being worked on. */
  taskId: string | null;
  log: LogEntry[];
  /** Ids of the bounties already paid out. */
  claimed: string[];

  /** Ids of the apps to block while studying. */
  blockedApps: string[];
};

export type NewTask = Pick<Task, 'id' | 'title' | 'subject' | 'due' | 'minutes'>;

export type Action =
  | { type: 'chooseCircuit'; circuit: CircuitId }
  | { type: 'chooseRoom'; room: number }
  | { type: 'startSession'; now: number; minutes: number; pulses: number }
  | { type: 'checkTimer'; now: number }
  | { type: 'stopEarly' }
  | { type: 'endPulseRun' }
  | { type: 'makeEasier' }
  | { type: 'winFight'; reward: Reward }
  | { type: 'scanCreature' }
  | { type: 'leaveRoom' }
  | { type: 'setBreak'; style: BreakStyle; fixed: number }
  | { type: 'upgrade'; item: ItemId }
  | { type: 'equip'; item: ItemId }
  | { type: 'unequip'; item: ItemId }
  | { type: 'addSubject'; name: string }
  | { type: 'chooseSubject'; subject: string | null }
  | { type: 'addTask'; task: NewTask; now: number }
  | { type: 'chooseTask'; id: string | null }
  | { type: 'moveTask'; id: string; by: 1 | -1 }
  | { type: 'suggestOrder'; now: number }
  | { type: 'finishTask'; id: string }
  | { type: 'claimBounty'; id: string; now: number }
  | { type: 'setBlockedApps'; ids: string[] };

const NO_PROGRESS: Progress = { cleared: [], laps: 0 };

export const NEW_SAVE: Save = {
  version: 2,
  circuit: 'starter',
  room: 0,
  progress: { starter: NO_PROGRESS, coolant: NO_PROGRESS, garden: NO_PROGRESS, dark: NO_PROGRESS },
  door: { state: 'locked' },
  session: null,
  pulse: null,
  breakStyle: 'fixed',
  fixedBreak: 10,
  breakEndsAt: null,
  parts: 0,
  items: STARTING_ITEMS,
  loadout: STARTING_LOADOUT,
  creatures: [],
  beaten: [],
  subjects: [],
  subject: null,
  tasks: [],
  taskId: null,
  log: [],
  claimed: [],
  blockedApps: [],
};

const MINUTE = 60_000;

/** Fills in anything added to the game since the save was written. */
export function loadSave(stored: string): Save {
  const save = JSON.parse(stored) as Partial<Save>;
  if (save.version !== NEW_SAVE.version) return NEW_SAVE;
  return { ...NEW_SAVE, ...save, progress: { ...NEW_SAVE.progress, ...save.progress } };
}

/** The first circuit is always open. Beating a circuit's boss opens the one after it. */
export function isUnlocked(save: Save, id: CircuitId): boolean {
  const index = CIRCUITS.findIndex((circuit) => circuit.id === id);
  return index === 0 || save.progress[CIRCUITS[index - 1].id].laps > 0;
}

export const canUpgrade = (save: Save, item: ItemId) => {
  const next = item in save.items && nextLevel(item, save.items[item]);
  return !!next && save.parts >= next.cost;
};

/** The only way the save changes. Actions that don't fit the current state do nothing. */
export function update(save: Save, action: Action): Save {
  switch (action.type) {
    case 'chooseCircuit': {
      if (!isIdle(save) || !isUnlocked(save, action.circuit)) return save;
      const { cleared } = save.progress[action.circuit];
      const room = openableRooms(circuitById(action.circuit), cleared)[0];
      return { ...save, circuit: action.circuit, room };
    }
    case 'chooseRoom': {
      const { cleared } = save.progress[save.circuit];
      const openable = openableRooms(circuitById(save.circuit), cleared);
      if (!isIdle(save) || !openable.includes(action.room)) return save;
      return { ...save, room: action.room };
    }

    case 'startSession': {
      if (!isIdle(save)) return save;
      const session = { startedAt: action.now, endsAt: action.now + action.minutes * MINUTE };
      const newPulse =
        action.pulses > 1 ? { minutes: action.minutes, total: action.pulses, done: 0 } : null;
      return { ...save, session, pulse: save.pulse ?? newPulse, breakEndsAt: null };
    }
    case 'checkTimer':
      return save.session && action.now >= save.session.endsAt
        ? finishSession(save, save.session, action.now)
        : save;
    case 'stopEarly':
      return save.session ? { ...save, session: null } : save;
    case 'endPulseRun':
      return isIdle(save) ? { ...save, pulse: null } : save;

    case 'makeEasier': {
      if (save.door.state !== 'open') return save;
      const easier = easierClass(save.door.class);
      return easier ? { ...save, door: { state: 'open', class: easier.id } } : save;
    }
    case 'winFight':
      return save.door.state === 'open' ? clearRoom(save, action.reward) : save;
    case 'scanCreature': {
      if (save.door.state !== 'cleared' || !save.door.reward.creature) return save;
      const { reward } = save.door;
      return {
        ...save,
        creatures: [...save.creatures, reward.creature!],
        door: { state: 'cleared', reward: { ...reward, creature: null } },
      };
    }
    case 'leaveRoom':
      return save.door.state === 'cleared' ? leaveRoom(save) : save;
    case 'setBreak':
      return { ...save, breakStyle: action.style, fixedBreak: action.fixed };

    case 'upgrade': {
      if (!canUpgrade(save, action.item)) return save;
      const level = save.items[action.item];
      return {
        ...save,
        parts: save.parts - nextLevel(action.item, level)!.cost,
        items: { ...save.items, [action.item]: level + 1 },
      };
    }
    case 'equip':
      if (!isIdle(save) || !(action.item in save.items)) return save;
      return { ...save, loadout: { ...save.loadout, [ITEMS[action.item].slot]: action.item } };
    case 'unequip': {
      const { slot } = ITEMS[action.item];
      // A deck without a weapon can't win a fight.
      if (!isIdle(save) || slot === 'weapon' || save.loadout[slot] !== action.item) return save;
      const { [slot]: _removed, ...loadout } = save.loadout;
      return { ...save, loadout };
    }

    case 'addSubject': {
      const name = action.name.trim();
      if (!name) return save;
      const known = save.subjects.find((other) => other.toLowerCase() === name.toLowerCase());
      if (known) return { ...save, subject: known };
      return { ...save, subjects: [...save.subjects, name], subject: name };
    }
    case 'chooseSubject':
      return { ...save, subject: action.subject, taskId: null };

    case 'addTask': {
      const task: Task = { ...action.task, studied: 0, done: false };
      return { ...save, tasks: placeTask(save.tasks, task, action.now) };
    }
    case 'chooseTask': {
      const task = save.tasks.find(({ id, done }) => id === action.id && !done);
      if (!task) return { ...save, taskId: null };
      return { ...save, taskId: task.id, subject: task.subject };
    }
    case 'moveTask': {
      const from = save.tasks.findIndex(({ id }) => id === action.id);
      const to = from + action.by;
      if (from < 0 || to < 0 || to >= save.tasks.length) return save;
      const tasks = [...save.tasks];
      [tasks[from], tasks[to]] = [tasks[to], tasks[from]];
      return { ...save, tasks };
    }
    case 'suggestOrder':
      return { ...save, tasks: suggestOrder(save.tasks, dayOf(action.now)) };
    case 'finishTask':
      return {
        ...save,
        tasks: save.tasks.filter(({ id }) => id !== action.id),
        taskId: save.taskId === action.id ? null : save.taskId,
      };

    case 'claimBounty': {
      const today = dayOf(action.now);
      const bounty = bountiesFor(save.log, today).find(({ id }) => id === action.id);
      if (!bounty || bounty.progress < bounty.goal || save.claimed.includes(bounty.id)) return save;
      return { ...save, parts: save.parts + bounty.reward, claimed: [...save.claimed, bounty.id] };
    }
    case 'setBlockedApps':
      return { ...save, blockedApps: action.ids };
  }
}

/** Not studying and not inside a room. */
const isIdle = (save: Save) => save.door.state === 'locked' && !save.session;

function finishSession(save: Save, session: Session, now: number): Save {
  const minutes = Math.round((session.endsAt - session.startedAt) / MINUTE);
  const task = save.tasks.find(({ id }) => id === save.taskId);
  const entry: LogEntry = {
    endedAt: session.endsAt,
    minutes,
    subject: save.subject,
    task: task?.title ?? null,
    circuit: save.circuit,
    room: save.room,
  };
  const rest = breakMinutes(save.breakStyle, save.fixedBreak, minutes);
  return {
    ...save,
    session: null,
    door: { state: 'open', class: classFor(minutes).id },
    pulse: save.pulse && { ...save.pulse, done: save.pulse.done + 1 },
    // The break starts when the player is back, not when the timer ran out.
    breakEndsAt: rest === null ? null : now + rest * MINUTE,
    log: [...save.log, entry],
    tasks: save.tasks.map((other) =>
      other === task ? { ...task, studied: task.studied + minutes } : other,
    ),
  };
}

function clearRoom(save: Save, reward: Reward): Save {
  const { enemies } = circuitById(save.circuit).rooms[save.room];
  const progress = save.progress[save.circuit];
  const items = { ...save.items };
  const loadout = { ...save.loadout };
  for (const id of reward.items) {
    items[id] = 1;
    // New gear goes straight into an empty slot.
    loadout[ITEMS[id].slot] ??= id;
  }
  const lastSession = save.log.length - 1;
  return {
    ...save,
    door: { state: 'cleared', reward },
    parts: save.parts + reward.parts,
    items,
    loadout,
    beaten: [...new Set([...save.beaten, ...enemies])],
    progress: {
      ...save.progress,
      [save.circuit]: { ...progress, cleared: [...progress.cleared, save.room] },
    },
    log: save.log.map((entry, index) =>
      index === lastSession ? { ...entry, beaten: enemies.map((id) => ENEMIES[id].name) } : entry,
    ),
  };
}

/** Beating the boss finishes the lap, so the circuit locks up again and gets harder. */
function leaveRoom(save: Save): Save {
  const circuit = circuitById(save.circuit);
  const { cleared, laps } = save.progress[save.circuit];
  const progress = circuit.rooms[save.room].boss ? { cleared: [], laps: laps + 1 } : { cleared, laps };
  const openable = openableRooms(circuit, progress.cleared);
  const onward = openable.find((room) =>
    circuit.wires.some((wire) => wire.from === save.room && wire.to === room),
  );
  const runOver = save.pulse && save.pulse.done >= save.pulse.total;
  return {
    ...save,
    door: { state: 'locked' },
    room: onward ?? openable[0],
    progress: { ...save.progress, [save.circuit]: progress },
    pulse: runOver ? null : save.pulse,
  };
}

/** Slots a new task in where the navigator would put it, without moving the others. */
function placeTask(tasks: Task[], task: Task, now: number): Task[] {
  const today = dayOf(now);
  const before = tasks.findIndex((other) => suggestOrder([other, task], today)[0] === task);
  if (before < 0) return [...tasks, task];
  return [...tasks.slice(0, before), task, ...tasks.slice(before)];
}
