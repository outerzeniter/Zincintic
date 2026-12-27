import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import type { Save } from '../../game/save/save.ts';
import type { Action } from '../../game/save/update.ts';
import { calendarUrl, readCalendar } from '../../game/study/calendar.ts';

const SYNC_EVERY = 60 * 60_000;
const TIMEOUT = 20_000;

export type CalendarSync = {
  state: 'idle' | 'busy' | 'failed';
  /** What went wrong, for the player. */
  problem: string | null;
  /** Reads the calendar at this link and adds what is due. */
  sync: (link: string) => Promise<void>;
};

/** Reads the player's school calendar when they ask, and about once an hour while playing. */
export function useCalendar(save: Save | null, dispatch: (action: Action) => void): CalendarSync {
  const [state, setState] = useState<CalendarSync['state']>('idle');
  const [problem, setProblem] = useState<string | null>(null);
  const busy = useRef(false);

  const sync = useCallback(
    async (link: string) => {
      if (busy.current) return;
      busy.current = true;
      setState('busy');
      setProblem(null);
      try {
        const url = calendarUrl(link);
        if (!url) throw new Problem("That doesn't look like a calendar link. It should start with https:// or webcal://.");
        const events = readCalendar(await download(url));
        if (!events) throw new Problem("That page isn't a calendar. Copy the link from Subscribe in your school's calendar.");
        dispatch({ type: 'readCalendar', url, events, now: Date.now() });
        setState('idle');
      } catch (error) {
        setProblem(
          error instanceof Problem
            ? error.message
            : 'Could not reach the calendar. Check your connection and try again.',
        );
        setState('failed');
      } finally {
        busy.current = false;
      }
    },
    [dispatch],
  );

  const url = save?.calendar?.url;
  const syncedAt = useRef(0);
  syncedAt.current = save?.calendar?.syncedAt ?? 0;

  useEffect(() => {
    if (!url) return;
    const refresh = () => {
      if (Date.now() - syncedAt.current >= SYNC_EVERY) sync(url);
    };
    refresh();
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') refresh();
    });
    return () => subscription.remove();
  }, [url, sync]);

  return { state, problem, sync };
}

/** An error with a message written for the player. */
class Problem extends Error {}

async function download(url: string): Promise<string> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT);
  try {
    const response = await fetch(url, { signal: abort.signal, credentials: 'omit' });
    if (!response.ok) {
      throw new Problem(`Your school's site refused the link (error ${response.status}). Copy a new one and try again.`);
    }
    return await response.text();
  } finally {
    clearTimeout(timer);
  }
}
