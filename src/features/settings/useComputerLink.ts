import { createContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import type { Save } from '../../game/save/save.ts';
import {
  channelOf, disconnected, endsWithGoodbye, messageFor, RELAY, type TimerMessage,
} from '../../game/study/computerLink.ts';

export type LinkState = 'sending' | 'sent' | 'failed';

/** Whether the computer has heard the latest from this phone. */
export const LinkStateContext = createContext<LinkState>('sending');

const RETRY_MS = [2000, 5000, 15_000, 60_000];
const GIVE_UP_MS = 10_000;
const BROWSE_MS = 600;

/** Another relay can be used for testing. */
const relay = process.env.EXPO_PUBLIC_RELAY || RELAY;

async function ask(path: string, options?: { method: string; body: string }): Promise<string> {
  const giveUp = new AbortController();
  const timer = setTimeout(() => giveUp.abort(), GIVE_UP_MS);
  try {
    const response = await fetch(`${relay}/${path}`, { ...options, signal: giveUp.signal });
    if (!response.ok) throw new Error(`The relay answered ${response.status}`);
    return await response.text();
  } finally {
    clearTimeout(timer);
  }
}

/** The timer goes in the body, because the relay keeps a record of addresses. */
const post = (code: string, message: TimerMessage) =>
  ask(channelOf(code), { method: 'POST', body: JSON.stringify(message) });

/** Whether the box was closed on the computer, which disconnects it. */
const isClosed = async (code: string) => endsWithGoodbye(await ask(`${channelOf(code)}/json?poll=1&since=latest`));

/** Tells the connected computer whenever the timer changes. `onClosed` is for when the box was closed there. */
export function useComputerLink(save: Save | null, onClosed: () => void): LinkState {
  const [state, setState] = useState<LinkState>('sending');
  const code = save?.settings.computer ?? null;
  const latest = useRef(save);
  latest.current = save;
  /** A code whose computer said goodbye. */
  const closed = useRef<string | null>(null);

  useEffect(() => {
    if (!code) return;
    return () => {
      if (closed.current === code) return;
      // Only the last goodbye. If it gets lost, the computer keeps what it last heard until the timer ends.
      post(code, disconnected(latest.current!.circuit)).catch(() => {});
    };
  }, [code]);

  const { circuit, session, breakEndsAt, door } = save ?? {};
  useEffect(() => {
    if (!code) return;
    let over = false;
    let timer: ReturnType<typeof setTimeout>;
    const send = async (tries: number) => {
      clearTimeout(timer);
      try {
        // Has to come first, because the next message takes the place of the goodbye.
        if (await isClosed(code)) {
          if (over) return;
          closed.current = code;
          onClosed();
          return;
        }
        if (over) return;
        await post(code, messageFor(latest.current!, Date.now()));
        if (!over) setState('sent');
      } catch {
        if (over) return;
        setState('failed');
        timer = setTimeout(send, RETRY_MS[Math.min(tries, RETRY_MS.length - 1)], tries + 1);
      }
    };
    setState('sending');
    // Looking through the Circuits shouldn't send a message for each one.
    timer = setTimeout(send, session ? 0 : BROWSE_MS, 0);
    // The box may have been closed since, or the last message may not have been sent.
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') send(0);
    });
    return () => {
      over = true;
      clearTimeout(timer);
      subscription.remove();
    };
  }, [code, onClosed, circuit, session?.endsAt, session?.pausedAt, breakEndsAt, door?.state]);

  return state;
}
