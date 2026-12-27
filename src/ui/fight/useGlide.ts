import { useEffect, useRef, useState } from 'react';

import { useReducedMotion } from '../shared/useReducedMotion';
import type { Corner } from './perspective';

/** How long everyone takes to get to another tile. */
export const GLIDE_MS = 220;

/** Moves the view to a new corner bit by bit, at the same pace as the pictures on the floor. */
export function useGlide({ column, row }: Corner): Corner {
  const reducedMotion = useReducedMotion();
  const [now, setNow] = useState({ column, row });
  const shown = useRef(now);

  useEffect(() => {
    const from = shown.current;
    if (from.column === column && from.row === row) return;
    const show = (corner: Corner) => {
      shown.current = corner;
      setNow(corner);
    };
    if (reducedMotion) return show({ column, row });

    const started = Date.now();
    let request = requestAnimationFrame(function move() {
      const time = Math.min(1, (Date.now() - started) / GLIDE_MS);
      const done = 1 - (1 - time) ** 2;
      show({
        column: from.column + (column - from.column) * done,
        row: from.row + (row - from.row) * done,
      });
      if (time < 1) request = requestAnimationFrame(move);
    });
    return () => cancelAnimationFrame(request);
  }, [column, row, reducedMotion]);

  return now;
}
