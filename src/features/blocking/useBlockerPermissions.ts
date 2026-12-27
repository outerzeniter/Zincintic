import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { focusBlocker } from '../../../modules/focus-blocker';

/** Whether app blocking is allowed. Checked again whenever the player returns from settings. */
export function useBlockerPermissions() {
  const [permissions, setPermissions] = useState(() => focusBlocker?.getPermissions() ?? null);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setPermissions(focusBlocker?.getPermissions() ?? null);
    });
    return () => subscription.remove();
  }, []);

  return permissions;
}
