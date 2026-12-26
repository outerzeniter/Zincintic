import { useEffect, useState } from 'react';

import { useReducedMotion } from './useReducedMotion';

const FRAME_MS = 600;

// One clock for all pictures, so they change together instead of each redrawing on its own.
const listeners = new Set<(tick: number) => void>();
let clock: ReturnType<typeof setInterval> | undefined;
let tick = 0;

function listen(listener: (tick: number) => void) {
  listeners.add(listener);
  clock ??= setInterval(() => {
    tick++;
    listeners.forEach((each) => each(tick));
  }, FRAME_MS);
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    clearInterval(clock);
    clock = undefined;
  };
}

/** Which of a picture's frames to show now. Stays on the first when it shouldn't move. */
export function useArtFrame(count: number, animated: boolean): number {
  const moving = !useReducedMotion() && animated && count > 1;
  const [now, setNow] = useState(tick);
  useEffect(() => (moving ? listen(setNow) : undefined), [moving]);
  return moving ? now % count : 0;
}
