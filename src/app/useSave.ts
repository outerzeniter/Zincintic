import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';

import { loadSave } from '../game/save/load.ts';
import { NEW_SAVE, type Save } from '../game/save/save.ts';
import { type Action, update } from '../game/save/update.ts';

const KEY = 'zincintic-save';

/** The saved game, or null while it loads. Every change is written to the phone. */
export function useSave() {
  const [save, setSave] = useState<Save | null>(null);
  const latest = useRef<Save | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((stored) => (stored ? loadSave(stored) : NEW_SAVE))
      .catch((error) => {
        console.warn('Could not read the save, starting a new game', error);
        return NEW_SAVE;
      })
      .then((loaded) => {
        latest.current = loaded;
        setSave(loaded);
      });
  }, []);

  const replace = useCallback((next: Save) => {
    latest.current = next;
    setSave(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch((error) =>
      console.warn('Could not write the save', error),
    );
  }, []);

  /** Applies an action and returns the new save. */
  const dispatch = useCallback(
    (action: Action): Save => {
      const before = latest.current ?? NEW_SAVE;
      const after = update(before, action);
      if (after !== before) replace(after);
      return after;
    },
    [replace],
  );

  return { save, dispatch, replace };
}
