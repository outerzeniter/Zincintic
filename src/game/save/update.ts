import { ENEMIES } from '../fight/enemies.ts';
import { type ItemId, ITEMS, MERGE_COST, NOT_UPGRADED, upgraded, type UpgradeKind } from '../items/items.ts';
import { addMaterials, upgradeCost } from '../items/materials.ts';
import type { Reward } from '../items/rewards.ts';
import { bountiesFor } from '../study/bounties.ts';
import { breakMinutes, type BreakStyle } from '../study/breaks.ts';
import type { CalendarEvent } from '../study/calendar.ts';
import { dayOf, seedFrom } from '../study/dates.ts';
import { snapMinutes } from '../study/duration.ts';
import { suggestOrder, type Task } from '../study/navigator.ts';
import type { LogEntry } from '../study/studyLog.ts';
import { circuitById, type CircuitId, openableRooms } from '../world/circuits.ts';
import { classFor, type ClassId, easierClass } from '../world/classes.ts';
import { guards, lastGuard } from '../world/guards.ts';
import {
  canMerge, canUpgrade, isIdle, isUnlocked, MOST_TASK_MINUTES, pausesFor, type Save, type SectionPage, 
  type Session, TIME_STEP,
} from './save.ts';
import type { Settings } from './settings.ts';
import { addEvents, placeTask, readCalendar } from './tasks.ts';

const MINUTE = 60_000;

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
  | { type: 'deleteSubject'; subject: string }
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
  | { type: 'visit'; page: SectionPage }
  | { type: 'setBlockedApps'; ids: string[] }
  | { type: 'changeSettings'; changes: Partial<Settings> };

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
        cogs: save.cogs - cost.cogs,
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

    case 'deleteSubject': {
      const { subject } = action;
      // The study log keeps it, because that time was still studied.
      return {
        ...save,
        subjects: save.subjects.filter((other) => other !== subject),
        subject: save.subject === subject ? null : save.subject,
        tasks: save.tasks.map((task) => (task.subject === subject ? { ...task, subject: null } : task)),
      };
    }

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
      return { ...save, cogs: save.cogs + bounty.reward, claimed: [...save.claimed, bounty.id] };
    }
    case 'visit':
      return save.visited.includes(action.page) ? save : { ...save, visited: [...save.visited, action.page] };
    case 'changeSettings':
      return { ...save, settings: { ...save.settings, ...action.changes } };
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
    cogs: save.cogs - MERGE_COST,
    items,
    loadout,
    merged: [...save.merged, ...from],
  };
}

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
  const circuit = circuitById(save.circuit);
  const enemies = [...guards(circuit, visit), lastGuard(circuit, visit)?.id].filter((id) => id !== undefined);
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
    cogs: save.cogs + reward.cogs,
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
  const progress = circuit.rooms[save.room].guard === 'boss' ? { cleared: [], laps: laps + 1 } : { cleared, laps };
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
