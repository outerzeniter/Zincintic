import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import type { Save } from '../../game/save/save.ts';
import type { Action } from '../../game/save/update.ts';
import { dayOf } from '../../game/study/dates.ts';
import { ChoiceRow, Title } from '../../ui/components';
import { BountiesPage } from './BountiesPage';
import { NavigatorPage } from './NavigatorPage';
import { RunLogPage } from './RunLogPage';
import type { CalendarSync } from './useCalendar';

const PAGES = [
  { id: 'route', name: 'Navigator' },
  { id: 'bounties', name: 'Bounties' },
  { id: 'log', name: 'Run log' },
] as const;

type Page = (typeof PAGES)[number]['id'];
type Props = {
  save: Save;
  dispatch: (action: Action) => void;
  calendar: CalendarSync;
  onStudy: () => void;
};

export function MissionsScreen({ save, dispatch, calendar, onStudy }: Props) {
  const [page, setPage] = useState<Page>('route');
  const today = dayOf(Date.now());

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Title>Mission Board</Title>
      <ChoiceRow label="Mission Board page" options={[...PAGES]} selected={page} onSelect={setPage} />
      {page === 'route' && (
        <NavigatorPage save={save} dispatch={dispatch} calendar={calendar} onStudy={onStudy} today={today} />
      )}
      {page === 'bounties' && <BountiesPage save={save} dispatch={dispatch} today={today} />}
      {page === 'log' && <RunLogPage save={save} today={today} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 14 },
});
