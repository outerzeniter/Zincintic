import { useEffect } from 'react';

import { playLoop } from './player';
import type { LoopName } from './sounds';

/** Plays a background sound for as long as this screen is open. */
export function useLoop(name: LoopName | null) {
  useEffect(() => {
    playLoop(name);
    return () => playLoop(null);
  }, [name]);
}
