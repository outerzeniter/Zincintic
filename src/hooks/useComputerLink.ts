import { createContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import type { Save } from '../game/save/save.ts';
import { channelOf, DISCONNECTED, messageFor, RELAY, type TimerMessage } from '../game/study/computerLink.ts';

export type LinkState = 'sending' | 'sent' | 'failed';

/** Whether the computer has heard the latest from this phone. */
export const LinkStateContext = createContext<LinkState>('sending');

const RETRY_MS = [2000, 5000, 15_000, 60_000];
const GIVE_UP_MS = 10_000;

/** Another relay can be used for testing. */
const relay = process.env.EXPO_PUBLIC_RELAY || RELAY;

async function post(code: string, message: TimerMessage) {
  const giveUp = new AbortController();
  const timer = setTimeout(() => giveUp.abort(), GIVE_UP_MS);
  try {
    // The timer goes in the body, because the relay keeps a record of addresses.
    const response = await fetch(`${relay}/${channelOf(code)}`, {
      method: 'POST',
      body: JSON.stringify(message),
      signal: giveUp.signal,
    });
    if (!response.ok) throw new Error(`The relay answered ${response.status}`);
  } finally {
    clearTimeout(timer);
  }
}

/** Tells the connected computer whenever the timer changes. */
export function useComputerLink(save: Save | null): LinkState {
  const [state, setState] = useState<LinkState>('sending');
  const code = save?.settings.computer ?? null;
  const latest = useRef(save);
  latest.current = save;

  useEffect(() => {
    if (!code) return;
    return () => {
      // Only the last goodbye. If it gets lost, the computer keeps what it last heard until the timer ends.
      post(code, DISCONNECTED).catch(() => {});
    };
  }, [code]);

  const { session, breakEndsAt, door } = save ?? {};
  useEffect(() => {
    if (!code) return;
    let over = false;
    let timer: ReturnType<typeof setTimeout>;
    let sent = false;
    const send = async (tries: number) => {
      clearTimeout(timer);
      try {
        await post(code, messageFor(latest.current!, Date.now()));
        sent = true;
        if (!over) setState('sent');
      } catch {
        if (over) return;
        setState('failed');
        timer = setTimeout(send, RETRY_MS[Math.min(tries, RETRY_MS.length - 1)], tries + 1);
      }
    };
    setState('sending');
    send(0);
    // Timers stand still while the phone sleeps, so try again right away when the game is back.
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active' && !sent) send(0);
    });
    return () => {
      over = true;
      clearTimeout(timer);
      subscription.remove();
    };
  }, [code, session?.endsAt, session?.pausedAt, breakEndsAt, door?.state]);

  return state;
}
