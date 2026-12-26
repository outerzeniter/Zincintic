import { bountiesFor } from './bounties.ts';
import { type BreakStyle, breakMinutes } from './breaks.ts';
import { type CalendarEvent, guessMinutes } from './calendar.ts';
import { CIRCUITS, circuitById, type CircuitId, guards, openableRooms } from './circuits.ts';
import { classById, type ClassId, classFor, easierClass } from './classes.ts';
import { addDays, dayOf, seedFrom } from './dates.ts';
import { snapMinutes } from './duration.ts';
import { ENEMIES } from './enemies.ts';
import {
  type ItemId,
  ITEMS,
  levelOf,
  type Loadout,
  MERGE_COST,
  MERGE_LEVEL,
  NOT_UPGRADED,
  type OwnedItems,
  STARTING_ITEMS,
  STARTING_LOADOUT,
  upgraded,
  type UpgradeKind,
  type Upgrades,
} from './items.ts';
import { addMaterials, canAfford, type Materials, upgradeCost } from './materials.ts';
import { suggestOrder, type Task } from './navigator.ts';
import type { Reward } from './rewards.ts';
import type { LogEntry } from './studyLog.ts';

export type Session = {
  startedAt: number;
  /** Moves later when a pause ends. */
  endsAt: number;
  minutes: number;
  pausedAt: number | null;
  pausesLeft: number;
};

/** Several sessions in a row, with a room to fight in after each. */
export type PulseRun = { minutes: number; total: number; done: number };

/**
 * locked: the next door needs a study session.
 * open: a session was finished and the fight behind the door hasn't been won yet. The seed decides
 *   which enemies are inside, and the minutes studied decide what it holds. `eased` counts how often
 *   it was made easier.
 * cleared: the fight is won and the player can collect what it left behind.
 */
export type Door =
  | { state: 'locked' }
  | { state: 'open'; class: ClassId; seed: number; minutes: number; eased: number }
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
  materials: Materials;
  items: OwnedItems;
  loadout: Loadout;
  /** Items used up by merging. They don't turn up again. */
  merged: ItemId[];
  creatures: string[];
  /** Ids of the enemies beaten at least once. */
  beaten: string[];

  subjects: string[];
  subject: string | null;
  tasks: Task[];
  /** The task being worked on. */
  taskId: string | null;
  log: LogEntry[];
  calendar: Calendar | null;
  /** Calendar events that were finished or removed, so they don't come back. */
  dismissed: string[];
  /** Ids of the bounties already paid out. */
  claimed: string[];

  /** Ids of the apps to block while studying. */
  blockedApps: string[];
};

/** A school calendar that tasks are read from. */
export type Calendar = {
  /** Anyone with this link can read the calendar, so it never leaves the phone. */
  url: string;
  syncedAt: number;
  /** Coming events that aren't something to hand in, which the player can add by hand. */
  others: CalendarEvent[];
};

export type NewTask = Pick<Task, 'id' | 'title' | 'subject' | 'due' | 'dueTime' | 'minutes'>;

export type Action =
  | { type: 'chooseCircuit'; circuit: CircuitId }
  | { type: 'chooseRoom'; room: number }
  | { type: 'startSession'; now: number; minutes: number; pulses: number }
  | { type: 'checkTimer'; now: number }
  | { type: 'pause'; now: number }
  | { type: 'resume'; now: number }
  | { type: 'stopEarly' }
  | { type: 'endPulseRun' }
  | { type: 'makeEasier' }
  | { type: 'winFight'; reward: Reward }
  | { type: 'scanCreature' }
  | { type: 'leaveRoom' }
  | { type: 'setBreak'; style: BreakStyle; fixed: number }
  | { type: 'upgrade'; item: ItemId; kind: UpgradeKind }
  | { type: 'merge'; into: ItemId }
  | { type: 'equip'; item: ItemId }
  | { type: 'unequip'; item: ItemId }
  | { type: 'addSubject'; name: string }
  | { type: 'chooseSubject'; subject: string | null }
  | { type: 'addTask'; task: NewTask; now: number }
  | { type: 'chooseTask'; id: string | null }
  | { type: 'moveTask'; id: string; by: 1 | -1 }
  | { type: 'suggestOrder'; now: number }
  | { type: 'setTaskMinutes'; id: string; minutes: number }
  | { type: 'finishTask'; id: string }
  | { type: 'readCalendar'; url: string; events: CalendarEvent[]; now: number }
  | { type: 'addEvent'; id: string; now: number }
  | { type: 'forgetCalendar' }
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
  materials: {},
  items: STARTING_ITEMS,
  loadout: STARTING_LOADOUT,
  merged: [],
  creatures: [],
  beaten: [],
  subjects: [],
  subject: null,
  tasks: [],
  taskId: null,
  log: [],
  calendar: null,
  dismissed: [],
  claimed: [],
  blockedApps: [],
};

const MINUTE = 60_000;

/** How often a session can be paused: once, and once more for every full hour. */
export const pausesFor = (minutes: number) => 1 + Math.floor(minutes / 60);

/** The time a task needs is set in steps of 15 minutes, up to 10 hours. */
export const TIME_STEP = 15;
export const MOST_TASK_MINUTES = 600;

/** Fills in anything added to the game since the save was written. */
export function loadSave(stored: string): Save {
  const save = JSON.parse(stored) as Partial<Save>;
  if (save.version !== NEW_SAVE.version) return NEW_SAVE;
  const items = Object.fromEntries(
    Object.entries(save.items ?? NEW_SAVE.items).map(([id, owned]) => [id, readUpgrades(owned)]),
  );
  return {
    ...NEW_SAVE,
    ...save,
    items,
    session: save.session ? readSession(save.session) : null,
    pulse: save.pulse ? { ...save.pulse, minutes: snapMinutes(save.pulse.minutes) } : null,
    door: readDoor(save.door ?? NEW_SAVE.door),
    beaten: (save.beaten ?? []).map((id) => RENAMED_ENEMIES[id] ?? id),
    progress: { ...NEW_SAVE.progress, ...save.progress },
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
    return { ...door, reward: { ...door.reward, materials: door.reward.materials ?? {} } };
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

/** The first circuit is always open. Beating a circuit's boss opens the one after it. */
export function isUnlocked(save: Save, id: CircuitId): boolean {
  const index = CIRCUITS.findIndex((circuit) => circuit.id === id);
  return index === 0 || save.progress[CIRCUITS[index - 1].id].laps > 0;
}

export function canUpgrade(save: Save, item: ItemId, kind: UpgradeKind): boolean {
  const upgrades = save.items[item];
  return !!upgrades && !!upgraded(item, upgrades, kind) && canAfford(save, upgradeCost(item, upgrades, kind));
}

export const canUpgradeAny = (save: Save, item: ItemId) =>
  canUpgrade(save, item, 'enhance') || canUpgrade(save, item, 'add');

/** An evolved item can be made once both of the items it needs are upgraded far enough. */
export function canMerge(save: Save, into: ItemId): boolean {
  const { from } = ITEMS[into];
  return (
    isIdle(save) &&
    save.parts >= MERGE_COST &&
    !!from?.every((id) => save.items[id] && levelOf(save.items[id]) >= MERGE_LEVEL)
  );
}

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
      const minutes = snapMinutes(action.minutes);
      const session: Session = {
        startedAt: action.now,
        endsAt: action.now + minutes * MINUTE,
        minutes,
        pausedAt: null,
        pausesLeft: pausesFor(minutes),
      };
      const newPulse =
        action.pulses > 1 ? { minutes, total: action.pulses, done: 0 } : null;
      return { ...save, session, pulse: save.pulse ?? newPulse, breakEndsAt: null };
    }
    case 'checkTimer':
      return save.session && !save.session.pausedAt && action.now >= save.session.endsAt
        ? finishSession(save, save.session, action.now)
        : save;
    case 'pause': {
      const { session } = save;
      if (!session || session.pausedAt || session.pausesLeft === 0 || action.now >= session.endsAt) return save;
      return {
        ...save,
        session: { ...session, pausedAt: action.now, pausesLeft: session.pausesLeft - 1 },
      };
    }
    case 'resume': {
      const { session } = save;
      if (!session?.pausedAt) return save;
      const paused = Math.max(0, action.now - session.pausedAt);
      return { ...save, session: { ...session, pausedAt: null, endsAt: session.endsAt + paused } };
    }
    case 'stopEarly':
      return save.session ? { ...save, session: null } : save;
    case 'endPulseRun':
      return isIdle(save) ? { ...save, pulse: null } : save;

    case 'makeEasier': {
      if (save.door.state !== 'open') return save;
      const easier = easierClass(save.door.class);
      if (!easier) return save;
      return { ...save, door: { ...save.door, class: easier.id, eased: save.door.eased + 1 } };
    }
    case 'winFight':
      return save.door.state === 'open' ? clearRoom(save, save.door, action.reward) : save;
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
      if (!canUpgrade(save, action.item, action.kind)) return save;
      const upgrades = save.items[action.item];
      const cost = upgradeCost(action.item, upgrades, action.kind);
      return {
        ...save,
        parts: save.parts - cost.parts,
        materials: addMaterials(save.materials, cost.materials, -1),
        items: { ...save.items, [action.item]: upgraded(action.item, upgrades, action.kind)! },
      };
    }
    case 'merge':
      return canMerge(save, action.into) ? merge(save, action.into) : save;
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
      return { ...save, tasks: suggestOrder(save.tasks, action.now) };
    case 'setTaskMinutes':
      return {
        ...save,
        tasks: save.tasks.map((task) =>
          task.id === action.id ? { ...task, minutes: Math.min(MOST_TASK_MINUTES, Math.max(TIME_STEP, action.minutes)) } : task,
        ),
      };
    case 'finishTask': {
      const event = save.tasks.find(({ id }) => id === action.id)?.event;
      return {
        ...save,
        dismissed: event ? [...save.dismissed, event] : save.dismissed,
        tasks: save.tasks.filter(({ id }) => id !== action.id),
        taskId: save.taskId === action.id ? null : save.taskId,
      };
    }
    case 'readCalendar':
      return readCalendar(save, action.url, action.events, action.now);
    case 'addEvent': {
      const event = save.calendar?.others.find(({ id }) => id === action.id);
      return event ? addEvents(save, [event], action.now) : save;
    }
    case 'forgetCalendar':
      return { ...save, calendar: null };

    case 'claimBounty': {
      const today = dayOf(action.now);
      const bounty = bountiesFor(save.log, today, save.claimed).find(({ id }) => id === action.id);
      if (!bounty || bounty.progress < bounty.goal || save.claimed.includes(bounty.id)) return save;
      return { ...save, parts: save.parts + bounty.reward, claimed: [...save.claimed, bounty.id] };
    }
    case 'setBlockedApps':
      return { ...save, blockedApps: action.ids };
  }
}

/** Uses up two items to make an evolved one. It is worn if either of them was. */
function merge(save: Save, into: ItemId): Save {
  const from = ITEMS[into].from!;
  const items = { ...save.items, [into]: NOT_UPGRADED };
  const loadout = { ...save.loadout };
  for (const id of from) {
    delete items[id];
    const { slot } = ITEMS[id];
    if (loadout[slot] !== id) continue;
    delete loadout[slot];
    loadout[ITEMS[into].slot] = into;
  }
  return {
    ...save,
    parts: save.parts - MERGE_COST,
    items,
    loadout,
    merged: [...save.merged, ...from],
  };
}

/** Not studying and not inside a room. */
const isIdle = (save: Save) => save.door.state === 'locked' && !save.session;

function finishSession(save: Save, session: Session, now: number): Save {
  const { minutes } = session;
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
    door: {
      state: 'open',
      class: classFor(minutes).id,
      seed: seedFrom(`room ${session.endsAt}`),
      minutes,
      eased: 0,
    },
    pulse: save.pulse && { ...save.pulse, done: save.pulse.done + 1 },
    // The break starts when the player is back, not when the timer ran out.
    breakEndsAt: rest === null ? null : now + rest * MINUTE,
    log: [...save.log, entry],
    tasks: save.tasks.map((other) =>
      other === task ? { ...task, studied: task.studied + minutes } : other,
    ),
  };
}

function clearRoom(save: Save, door: { class: ClassId; seed: number }, reward: Reward): Save {
  const visit = { room: save.room, classId: door.class, seed: door.seed };
  const enemies = guards(circuitById(save.circuit), visit);
  const progress = save.progress[save.circuit];
  const items = { ...save.items };
  const loadout = { ...save.loadout };
  for (const id of reward.items) {
    items[id] = NOT_UPGRADED;
    // New gear goes straight into an empty slot.
    loadout[ITEMS[id].slot] ??= id;
  }
  const lastSession = save.log.length - 1;
  return {
    ...save,
    door: { state: 'cleared', reward },
    parts: save.parts + reward.parts,
    materials: addMaterials(save.materials, reward.materials),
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

/** How far ahead calendar work is added, so the route isn't a whole semester long. */
const DAYS_AHEAD = 30;
/** Classes repeat a lot, so only the next few other events are kept. */
const MOST_OTHERS = 10;

/** Adds new work from the calendar, and moves tasks whose date or name changed at school. */
function readCalendar(save: Save, url: string, events: CalendarEvent[], now: number): Save {
  const today = dayOf(now);
  const byId = new Map(events.map((event) => [event.id, event]));
  const tasks = save.tasks.map((task) => {
    const event = task.event && byId.get(task.event);
    return event ? { ...task, title: event.title, due: event.due, dueTime: event.dueTime } : task;
  });
  const known = new Set([...save.dismissed, ...tasks.map(({ event }) => event)]);
  const coming = events
    .filter(({ id, due }) => !known.has(id) && due >= today && due <= addDays(today, DAYS_AHEAD))
    .sort((a, b) => a.due.localeCompare(b.due));
  const others = coming.filter(({ isDue }) => !isDue).slice(0, MOST_OTHERS);
  const calendar = { url, syncedAt: now, others };
  return addEvents({ ...save, tasks, calendar }, coming.filter(({ isDue }) => isDue), now);
}

function addEvents(save: Save, events: CalendarEvent[], now: number): Save {
  let { tasks } = save;
  for (const { id, title, course, due, dueTime } of events) {
    const minutes = guessMinutes(title);
    const task: Task = { id: `event ${id}`, title, subject: course, due, dueTime, minutes, studied: 0, done: false, event: id };
    tasks = placeTask(tasks, task, now);
  }
  const added = events.map(({ id }) => id);
  const courses = events.flatMap(({ course }) => course ?? []);
  return {
    ...save,
    tasks,
    subjects: [...new Set([...save.subjects, ...courses])],
    calendar: save.calendar && {
      ...save.calendar,
      others: save.calendar.others.filter(({ id }) => !added.includes(id)),
    },
  };
}

/** Slots a new task in where the navigator would put it, without moving the others. */
function placeTask(tasks: Task[], task: Task, now: number): Task[] {
  const before = tasks.findIndex((other) => suggestOrder([other, task], now)[0] === task);
  if (before < 0) return [...tasks, task];
  return [...tasks.slice(0, before), task, ...tasks.slice(before)];
}
