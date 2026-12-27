import { useCallback, useEffect, useState } from 'react';

import { FightScreen } from '../features/fight/FightScreen';
import { ReadyScreen } from '../features/fight/ReadyScreen';
import { RewardScreen } from '../features/fight/RewardScreen';
import { useCalendar } from '../features/missions/useCalendar';
import { LinkStateContext, useComputerLink } from '../features/settings/useComputerLink';
import { TimerScreen } from '../features/study/TimerScreen';
import type { Save } from '../game/save/save.ts';
import type { Action } from '../game/save/update.ts';
import { classById } from '../game/world/classes.ts';
import { playSound, setUpSound, setVolumes } from '../sound/player';
import { MenuScreens } from './MenuScreens';
import { useSave } from './useSave';
import { useStudySession } from './useStudySession';

// Dev Mode is left out of the normal app when it is built, together with everything in src/dev.
const DevMenu = process.env.EXPO_PUBLIC_DEV_MODE
  ? (require('../dev/DevMenu') as typeof import('../dev/DevMenu')).DevMenu
  : null;

/** Loads the save and shows the screen that fits it. */
export function Game() {
  const { save, dispatch, replace } = useSave();
  const linkState = useComputerLink(
    save,
    useCallback(() => dispatch({ type: 'changeSettings', changes: { computer: null } }), [dispatch]),
  );
  if (!save) return null;
  return (
    <>
      <LinkStateContext.Provider value={linkState}>
        <Screens save={save} dispatch={dispatch} />
      </LinkStateContext.Provider>
      {DevMenu && <DevMenu save={save} replace={replace} />}
    </>
  );
}

type ScreensProps = { save: Save; dispatch: (action: Action) => Save };

function Screens({ save, dispatch }: ScreensProps) {
  const calendar = useCalendar(save, dispatch);
  const { sounds, music } = save.settings;

  useEffect(setUpSound, []);
  useEffect(() => setVolumes(sounds, music), [sounds, music]);
  useEffect(() => playSound('boot'), []);
  /** The open door that you went through, by its seed. */
  const [entered, setEntered] = useState<number | null>(null);
  const { checkTimer, startStudying, pause, resume, stopEarly } = useStudySession(dispatch);

  if (save.session) {
    return (
      <TimerScreen
        save={save}
        session={save.session}
        onTimeUp={checkTimer}
        onPause={pause}
        onResume={resume}
        onStopEarly={stopEarly}
        onSettings={(changes) => dispatch({ type: 'changeSettings', changes })}
      />
    );
  }
  if (save.door.state === 'open') {
    const { class: classId, seed } = save.door;
    if (entered !== seed) {
      const place = `Room ${save.room + 1}, ${classById(classId).name}`;
      return <ReadyScreen key={seed} place={place} onReady={() => setEntered(seed)} />;
    }
    // The key starts a new fight when the player picks an easier class or enters another room.
    return <FightScreen key={`${save.circuit} ${save.room} ${classId} ${seed}`} classId={classId} save={save} dispatch={dispatch} />;
  }
  if (save.door.state === 'cleared') {
    return <RewardScreen save={save} reward={save.door.reward} dispatch={dispatch} />;
  }
  return <MenuScreens save={save} dispatch={dispatch} calendar={calendar} startStudying={startStudying} />;
}
