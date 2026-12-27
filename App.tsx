import { ChakraPetch_400Regular, ChakraPetch_600SemiBold } from '@expo-google-fonts/chakra-petch';
import { Oxanium_700Bold } from '@expo-google-fonts/oxanium';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { AppState, PermissionsAndroid, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { focusBlocker } from './modules/focus-blocker';
import { EVOLVED_ITEMS } from './src/game/items/items.ts';
import { canMerge, canUpgradeAny, type Save } from './src/game/save/save.ts';
import type { Action } from './src/game/save/update.ts';
import { bountiesFor } from './src/game/study/bounties.ts';
import { dayOf } from './src/game/study/dates.ts';
import { useCalendar } from './src/hooks/useCalendar';
import { LinkStateContext, useComputerLink } from './src/hooks/useComputerLink';
import { useSave } from './src/hooks/useSave';
import { BlockingScreen } from './src/screens/BlockingScreen';
import { CodexScreen } from './src/screens/CodexScreen';
import { FightScreen } from './src/screens/FightScreen';
import { GearScreen } from './src/screens/GearScreen';
import { MissionsScreen } from './src/screens/MissionsScreen';
import { RewardScreen } from './src/screens/RewardScreen';
import { StudyScreen } from './src/screens/StudyScreen';
import { TimerScreen } from './src/screens/TimerScreen';
import { playSound, setUpSound, setVolumes } from './src/sound/player';
import { CodeRain } from './src/ui/shared/CodeRain';
import { type TabId, Tabs } from './src/ui/shared/Tabs';
import { colors } from './src/ui/shared/theme';

// Dev Mode is left out of the normal app when it is built, together with everything in src/dev.
const DevMenu = process.env.EXPO_PUBLIC_DEV_MODE
  ? (require('./src/dev/DevMenu') as typeof import('./src/dev/DevMenu')).DevMenu
  : null;

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    ChakraPetch_400Regular,
    ChakraPetch_600SemiBold,
    Oxanium_700Bold,
  });
  // If the fonts can't load, the phone's own font is used instead.
  const ready = fontsLoaded || fontError !== null;

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SafeAreaView style={styles.root}>
        <CodeRain />
        {ready && <Game />}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function Game() {
  const { save, dispatch, replace } = useSave();
  const linkState = useComputerLink(
    save,
    useCallback(() => dispatch({ type: 'changeSettings', changes: { computer: null } }), [dispatch]),
  );
  if (!save) return null;
  return (
    <>
      <LinkStateContext.Provider value={linkState}>
        <Screens save={save} dispatch={dispatch} />
      </LinkStateContext.Provider>
      {DevMenu && <DevMenu save={save} replace={replace} />}
    </>
  );
}

type ScreensProps = { save: Save; dispatch: (action: Action) => Save };

function Screens({ save, dispatch }: ScreensProps) {
  const [tab, setTab] = useState<TabId>('circuit');
  const [choosingApps, setChoosingApps] = useState(false);
  const calendar = useCalendar(save, dispatch);
  const { sounds, music } = save.settings;

  useEffect(setUpSound, []);
  useEffect(() => setVolumes(sounds, music), [sounds, music]);

  const checkTimer = useCallback(() => {
    if (dispatch({ type: 'checkTimer', now: Date.now() }).session) return;
    focusBlocker?.stopSession();
    playSound('charged');
  }, [dispatch]);

  // The timer may have ended, or Android may have stopped the blocker, while the game was closed.
  useEffect(() => {
    const resume = () => {
      const { session, blockedApps } = dispatch({ type: 'checkTimer', now: Date.now() });
      if (session && !session.pausedAt) focusBlocker?.startSession(session.startedAt, session.endsAt, blockedApps);
    };
    resume();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') resume();
    });
    return () => subscription.remove();
  }, [dispatch]);

  const startStudying = async (minutes: number, pulses: number) => {
    // Studying still works if this is refused; only the "door charged" alert is lost.
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
    }
    const { session, blockedApps } = dispatch({
      type: 'startSession',
      now: Date.now(),
      minutes,
      pulses,
    });
    if (session) focusBlocker?.startSession(session.startedAt, session.endsAt, blockedApps);
  };

  const pause = () => {
    if (dispatch({ type: 'pause', now: Date.now() }).session?.pausedAt) focusBlocker?.stopSession();
  };

  const resume = () => {
    const { session, blockedApps } = dispatch({ type: 'resume', now: Date.now() });
    if (session) focusBlocker?.startSession(session.startedAt, session.endsAt, blockedApps);
  };

  const stopEarly = () => {
    dispatch({ type: 'stopEarly' });
    focusBlocker?.stopSession();
  };

  if (save.session) {
    return (
      <TimerScreen
        save={save}
        session={save.session}
        onTimeUp={checkTimer}
        onPause={pause}
        onResume={resume}
        onStopEarly={stopEarly}
        onSettings={(changes) => dispatch({ type: 'changeSettings', changes })}
      />
    );
  }
  if (save.door.state === 'open') {
    const { class: classId, seed } = save.door;
    // The key starts a new fight when the player picks an easier class or enters another room.
    return <FightScreen key={`${save.circuit} ${save.room} ${classId} ${seed}`} classId={classId} save={save} dispatch={dispatch} />;
  }
  if (save.door.state === 'cleared') {
    return <RewardScreen save={save} reward={save.door.reward} dispatch={dispatch} />;
  }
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
  root: { flex: 1, backgroundColor: colors.background },
  page: { flex: 1 },
});
