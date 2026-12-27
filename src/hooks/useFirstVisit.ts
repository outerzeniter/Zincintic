import { useEffect, useRef } from 'react';

import type { Save, SectionPage } from '../game/save/save.ts';
import type { Action } from '../game/save/update.ts';

/** Whether this page is seen for the first time ever. It stays true until you leave the page. */
export function useFirstVisit(page: SectionPage | undefined, save: Save, dispatch: (action: Action) => void): boolean {
  const seen = useRef<{ page?: SectionPage; first: boolean }>({ first: false });
  if (seen.current.page !== page) seen.current = { page, first: !!page && !save.visited.includes(page) };
  useEffect(() => {
    if (page) dispatch({ type: 'visit', page });
  }, [page, dispatch]);
  return seen.current.first;
}
