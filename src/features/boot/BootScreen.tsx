import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { DOOR } from '../../art/logo.ts';
import { AsciiArt, CHARACTER_WIDTH, LINE_HEIGHT, MONOSPACE } from '../../ui/AsciiArt';
import { colors } from '../../ui/theme';
import { useReducedMotion } from '../../ui/useReducedMotion';
import { BOOT_MS, bootFrame, COLUMNS, FRAME_MS, LETTERS_MS } from './bootFrames.ts';

const FADE_MS = 260;
/** Without animations there is less to look at. */
const STILL_MS = 1200;
const BAR = 24;

/** The Zincintic logo, while the game starts. Tap to skip it. */
export function BootScreen({ onDone }: { onDone: () => void }) {
  const { width } = useWindowDimensions();
  const still = useReducedMotion();
  const [ms, setMs] = useState(0);
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const started = Date.now();
    const frames = still ? undefined : setInterval(() => setMs(Date.now() - started), FRAME_MS);
    const fade = setTimeout(
      () =>
        Animated.timing(opacity, { toValue: 0, duration: FADE_MS, useNativeDriver: Platform.OS !== 'web' }).start(onDone),
      still ? STILL_MS : BOOT_MS,
    );
    return () => {
      clearInterval(frames);
      clearTimeout(fade);
    };
  }, [still, opacity, onDone]);

  const { rows, glitching, loaded } = bootFrame(still ? LETTERS_MS : ms, Math.random);
  const fontSize = Math.min(16, (width - 32) / (COLUMNS * CHARACTER_WIDTH));
  const letters = { fontSize, lineHeight: fontSize * LINE_HEIGHT, width: COLUMNS * CHARACTER_WIDTH * fontSize + 4 };
  const filled = Math.round(loaded * BAR);

  return (
    <Animated.View style={[styles.screen, { opacity }]}>
      <Pressable style={styles.screen} onPress={onDone} accessibilityLabel="Zincintic is starting. Tap to skip.">
        <AsciiArt art={DOOR} animated={!still} style={styles.door} />
        <View aria-hidden>
          {glitching && (
            <Text allowFontScaling={false} style={[styles.letters, letters, styles.ghost]}>
              {rows.join('\n')}
            </Text>
          )}
          <Text allowFontScaling={false} style={[styles.letters, letters]}>
            {rows.join('\n')}
          </Text>
        </View>
        <Text allowFontScaling={false} style={styles.bar} aria-hidden>
          [{'#'.repeat(filled)}
          <Text style={styles.empty}>{'-'.repeat(BAR - filled)}</Text>]
        </Text>
        <Text allowFontScaling={false} style={styles.status} aria-hidden>
          {loaded < 1 ? 'Powering the Circuit' : 'Power on'}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  door: { width: 220, height: 200, marginBottom: 28 },
  letters: { color: colors.heading, fontWeight: 'bold', ...MONOSPACE },
  ghost: { position: 'absolute', left: 4, top: 1, color: colors.accent, opacity: 0.6 },
  bar: { color: colors.accent, fontSize: 12, marginTop: 26, ...MONOSPACE },
  empty: { color: colors.line },
  status: { color: colors.muted, fontSize: 12, marginTop: 8, ...MONOSPACE },
});
