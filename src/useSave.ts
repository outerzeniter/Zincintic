import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';

import { type Action, NEW_SAVE, type Save, update } from './game/save.ts';

const KEY = 'zincintic-save';

/** The saved game, or null while it loads. Every change is written to the phone. */
export function useSave() {
  const [save, setSave] = useState<Save | null>(null);
  const latest = useRef<Save | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((stored) => (stored ? (JSON.parse(stored) as Save) : NEW_SAVE))
      .catch((error) => {
        console.warn('Could not read the save, starting a new game', error);
        return NEW_SAVE;
      })
      .then((loaded) => {
        latest.current = loaded;
        setSave(loaded);
      });
  }, []);

  /** Applies an action and returns the new save. */
  const dispatch = useCallback((action: Action): Save => {
    const before = latest.current ?? NEW_SAVE;
    const after = update(before, action);
    if (after !== before) {
      latest.current = after;
      setSave(after);
      AsyncStorage.setItem(KEY, JSON.stringify(after)).catch((error) =>
        console.warn('Could not write the save', error),
      );
    }
    return after;
  }, []);

  return { save, dispatch };
}
