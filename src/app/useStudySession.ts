import { useCallback, useEffect } from 'react';
import { AppState, PermissionsAndroid, Platform } from 'react-native';

import { focusBlocker } from '../../modules/focus-blocker';
import type { Save } from '../game/save/save.ts';
import type { Action } from '../game/save/update.ts';
import { playSound } from '../sound/player';

/** Starts, pauses and ends study sessions, and keeps the app blocker in step with them. */
export function useStudySession(dispatch: (action: Action) => Save) {
  const checkTimer = useCallback(() => {
    if (dispatch({ type: 'checkTimer', now: Date.now() }).session) return;
    focusBlocker?.stopSession();
    playSound('charged');
  }, [dispatch]);

  // The timer may have ended, or Android may have stopped the blocker, while the game was closed.
  useEffect(() => {
    const resume = () => {
      const { session, blockedApps } = dispatch({ type: 'checkTimer', now: Date.now() });
      if (session && !session.pausedAt) focusBlocker?.startSession(session.startedAt, session.endsAt, blockedApps);
    };
    resume();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') resume();
    });
    return () => subscription.remove();
  }, [dispatch]);

  const startStudying = async (minutes: number, pulses: number) => {
    // Studying still works if this is refused; only the "door charged" alert is lost.
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
    }
    const { session, blockedApps } = dispatch({
      type: 'startSession',
      now: Date.now(),
      minutes,
      pulses,
    });
    if (session) focusBlocker?.startSession(session.startedAt, session.endsAt, blockedApps);
  };

  const pause = () => {
    if (dispatch({ type: 'pause', now: Date.now() }).session?.pausedAt) focusBlocker?.stopSession();
  };

  const resume = () => {
    const { session, blockedApps } = dispatch({ type: 'resume', now: Date.now() });
    if (session) focusBlocker?.startSession(session.startedAt, session.endsAt, blockedApps);
  };

  const stopEarly = () => {
    dispatch({ type: 'stopEarly' });
    focusBlocker?.stopSession();
  };

  return { checkTimer, startStudying, pause, resume, stopEarly };
}
