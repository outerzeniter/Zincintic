import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BlockingScreen } from '../features/blocking/BlockingScreen';
import { CodexScreen } from '../features/codex/CodexScreen';
import { GearScreen } from '../features/gear/GearScreen';
import { MissionsScreen } from '../features/missions/MissionsScreen';
import type { CalendarSync } from '../features/missions/useCalendar';
import { StudyScreen } from '../features/study/StudyScreen';
import { EVOLVED_ITEMS } from '../game/items/items.ts';
import { canMerge, canUpgradeAny, type Save } from '../game/save/save.ts';
import type { Action } from '../game/save/update.ts';
import { bountiesFor } from '../game/study/bounties.ts';
import { dayOf } from '../game/study/dates.ts';
import { useLoop } from '../sound/useLoop';
import { type TabId, Tabs } from '../ui/Tabs';

type Props = {
  save: Save;
  dispatch: (action: Action) => Save;
  calendar: CalendarSync;
  startStudying: (minutes: number, pulses: number) => void;
};

/** The four tabs, for when you are neither studying nor in a room. */
export function MenuScreens({ save, dispatch, calendar, startStudying }: Props) {
  const [tab, setTab] = useState<TabId>('circuit');
  const [choosingApps, setChoosingApps] = useState(false);
  useLoop(tab === 'gear' || tab === 'codex' ? 'workshop' : 'menu');

  if (choosingApps) {
    return (
      <BlockingScreen
        blockedApps={save.blockedApps}
        onChange={(ids) => dispatch({ type: 'setBlockedApps', ids })}
        onDone={() => setChoosingApps(false)}
      />
    );
  }
  return (
    <>
      <View style={styles.page}>
        {tab === 'circuit' && (
          <StudyScreen
            save={save}
            dispatch={dispatch}
            onStart={startStudying}
            onChooseApps={() => setChoosingApps(true)}
          />
        )}
        {tab === 'missions' && (
          <MissionsScreen
            save={save}
            dispatch={dispatch}
            calendar={calendar}
            onStudy={() => setTab('circuit')}
          />
        )}
        {tab === 'gear' && <GearScreen save={save} dispatch={dispatch} />}
        {tab === 'codex' && <CodexScreen save={save} dispatch={dispatch} />}
      </View>
      <Tabs selected={tab} onSelect={setTab} marked={tabsToCheck(save)} />
    </>
  );
}

/** Tabs with something to collect: a finished bounty, or gear to upgrade or merge. */
function tabsToCheck(save: Save): TabId[] {
  const bounty = bountiesFor(save.log, dayOf(Date.now()), save.claimed).some(
    ({ id, progress, goal }) => progress === goal && !save.claimed.includes(id),
  );
  const upgrade = Object.values(save.loadout).some((id) => canUpgradeAny(save, id));
  const merge = EVOLVED_ITEMS.some(({ id }) => canMerge(save, id));
  return [...(bounty ? ['missions' as const] : []), ...(upgrade || merge ? ['gear' as const] : [])];
}

const styles = StyleSheet.create({
  page: { flex: 1 },
});
