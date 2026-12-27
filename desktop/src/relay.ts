// Listens for what the phone says. See src/game/study/computerLink.ts in the game.

import { channelOf, readMessage, type TimerMessage } from '../../src/game/study/computerLink.ts';

/** A message, and when it was true on this computer's clock. */
export type Heard = { message: TimerMessage; since: number };

/** The relay sends a sign of life every 45 seconds, so after this long the connection is dead. */
const SILENCE_MS = 120_000;
const RETRY_MS = [1000, 3000, 10_000, 30_000];

type Listener = {
  onHeard: (heard: Heard) => void;
  onConnected: (connected: boolean) => void;
};

/** Listens until it is stopped, and connects again when the internet drops. */
export function listen(relay: string, code: string, fetcher: typeof fetch, { onHeard, onConnected }: Listener) {
  let stopped = false;
  let tries = 0;
  let current: AbortController | null = null;
  let wait: NodeJS.Timeout | undefined;

  const connect = async () => {
    const connection = new AbortController();
    current = connection;
    let silence = setTimeout(() => connection.abort(), SILENCE_MS);
    try {
      // `since=latest` also gives the last message from before we were listening.
      const response = await fetcher(`${relay}/${channelOf(code)}/json?since=latest`, { signal: connection.signal });
      if (!response.ok || !response.body) throw new Error(`The relay answered ${response.status}`);
      onConnected(true);
      const clock = relayClock(response.headers.get('date'));

      const decoder = new TextDecoder();
      let rest = '';
      for await (const bytes of response.body as unknown as AsyncIterable<Uint8Array>) {
        tries = 0;
        clearTimeout(silence);
        silence = setTimeout(() => connection.abort(), SILENCE_MS);
        const lines = (rest + decoder.decode(bytes, { stream: true })).split('\n');
        rest = lines.pop()!;
        for (const line of lines) {
          const heard = readLine(line, clock);
          if (heard && !connection.signal.aborted) onHeard(heard);
        }
      }
    } catch {
      // Tried again below.
    } finally {
      clearTimeout(silence);
    }
    if (stopped || current !== connection) return;
    onConnected(false);
    wait = setTimeout(connect, RETRY_MS[Math.min(tries++, RETRY_MS.length - 1)]);
  };

  const drop = () => {
    clearTimeout(wait);
    const old = current;
    current = null;
    old?.abort();
  };

  connect();
  return {
    stop() {
      stopped = true;
      drop();
    },
    /** For when the computer wakes up, because the old connection may be dead without saying so. */
    reconnect() {
      drop();
      tries = 0;
      connect();
    },
  };
}

/**
 * This computer's clock may be off, so the age of a message is measured with the relay's clock.
 * Returns how old something the relay stamped is, in milliseconds.
 */
function relayClock(date: string | null): (stamp: number) => number {
  const ahead = date ? Date.now() - Date.parse(date) : 0;
  return (stamp) => {
    const age = Date.now() - ahead - stamp * 1000;
    // Stamps are whole seconds. Anything this new has just been sent.
    return age < 2000 ? 0 : age;
  };
}

function readLine(line: string, ageOf: (stamp: number) => number): Heard | null {
  if (!line.trim()) return null;
  try {
    const { event, message, time } = JSON.parse(line);
    const read = event === 'message' ? readMessage(message) : null;
    return read && { message: read, since: Date.now() - ageOf(time) };
  } catch {
    return null;
  }
}
