import { ChakraPetch_400Regular, ChakraPetch_600SemiBold } from '@expo-google-fonts/chakra-petch';
import { Oxanium_700Bold } from '@expo-google-fonts/oxanium';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { Game } from './src/app/Game';
import { BootScreen } from './src/features/boot/BootScreen';
import { CodeRain } from './src/ui/CodeRain';
import { colors } from './src/ui/theme';

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    ChakraPetch_400Regular,
    ChakraPetch_600SemiBold,
    Oxanium_700Bold,
  });
  // If the fonts can't load, the phone's own font is used instead.
  const ready = fontsLoaded || fontError !== null;
  const [booted, setBooted] = useState(false);
  const boot = useCallback(() => setBooted(true), []);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SafeAreaView style={styles.root}>
        <CodeRain />
        {booted ? ready && <Game /> : <BootScreen onDone={boot} />}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
});
