import { ChakraPetch_400Regular, ChakraPetch_600SemiBold } from '@expo-google-fonts/chakra-petch';
import { Oxanium_700Bold } from '@expo-google-fonts/oxanium';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { AppState, PermissionsAndroid, Platform, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { focusBlocker } from './modules/focus-blocker';
import { placeOnCircuit } from './src/game/circuit.ts';
import { BlockingScreen } from './src/screens/BlockingScreen';
import { FightScreen } from './src/screens/FightScreen';
import { StudyScreen } from './src/screens/StudyScreen';
import { TimerScreen } from './src/screens/TimerScreen';
import { UpgradeScreen } from './src/screens/UpgradeScreen';
import { CodeRain } from './src/ui/CodeRain';
import { colors } from './src/ui/theme';
import { useSave } from './src/useSave';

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
  const { save, dispatch } = useSave();
  const [choosingApps, setChoosingApps] = useState(false);
  const loaded = save !== null;

  const checkTimer = useCallback(() => {
    if (!dispatch({ type: 'checkTimer', now: Date.now() }).session) focusBlocker?.stopSession();
  }, [dispatch]);

  // The timer may have ended, or Android may have stopped the blocker, while the game was closed.
  useEffect(() => {
    if (!loaded) return;
    const resume = () => {
      const { session, blockedApps } = dispatch({ type: 'checkTimer', now: Date.now() });
      if (session) focusBlocker?.startSession(session.startedAt, session.endsAt, blockedApps);
    };
    resume();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') resume();
    });
    return () => subscription.remove();
  }, [loaded, dispatch]);

  if (!save) return null;

  const startStudying = async (minutes: number) => {
    // Studying still works if this is refused; only the "door charged" alert is lost.
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
    }
    const { session, blockedApps } = dispatch({ type: 'startSession', now: Date.now(), minutes });
    if (session) focusBlocker?.startSession(session.startedAt, session.endsAt, blockedApps);
  };

  const stopEarly = () => {
    dispatch({ type: 'stopEarly' });
    focusBlocker?.stopSession();
  };

  if (save.session) {
    return (
      <TimerScreen
        room={save.room}
        session={save.session}
        onTimeUp={checkTimer}
        onStopEarly={stopEarly}
      />
    );
  }
  if (save.door === 'open') {
    return (
      <FightScreen
        room={placeOnCircuit(save.room).index + 1}
        items={save.items}
        onWin={(parts) => dispatch({ type: 'winFight', parts })}
      />
    );
  }
  if (save.door === 'cleared') {
    return (
      <UpgradeScreen
        room={placeOnCircuit(save.room).index + 1}
        parts={save.parts}
        items={save.items}
        onUpgrade={(item) => dispatch({ type: 'upgrade', item })}
        onNextRoom={() => dispatch({ type: 'nextRoom' })}
      />
    );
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
    <StudyScreen save={save} onStart={startStudying} onChooseApps={() => setChoosingApps(true)} />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
});
