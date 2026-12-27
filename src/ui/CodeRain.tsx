import { memo, useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { colors } from './theme';
import { useReducedMotion } from './useReducedMotion';

const ROW = 14;
const COLUMN = 14;
/** Share of columns that have falling code, as on the planning site. */
const DENSITY = 0.3;
const SYMBOLS = '<>/\\{}[]=+*:;#$&|~';

/** The falling green code behind every screen. */
export const CodeRain = memo(function CodeRain() {
  const { width, height } = useWindowDimensions();
  const columns = useMemo(
    () => Array.from({ length: Math.ceil(width / COLUMN) }, (_, i) => i).filter(() => Math.random() < DENSITY),
    [width],
  );

  return (
    <View
      style={styles.rain}
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      {columns.map((column) => (
        <Strand key={column} x={column * COLUMN} screenHeight={height} />
      ))}
    </View>
  );
});

function Strand({ x, screenHeight }: { x: number; screenHeight: number }) {
  const reducedMotion = useReducedMotion();
  const glyphs = useMemo(
    () => Array.from({ length: 11 + Math.floor(Math.random() * 22) }, randomGlyph),
    [],
  );
  const start = useMemo(Math.random, []);
  const fall = useRef(new Animated.Value(start)).current;

  useEffect(() => {
    if (reducedMotion) return;
    const wholeFall = 9_000 + Math.random() * 14_000;
    const run = (from: number) => {
      fall.setValue(from);
      Animated.timing(fall, {
        toValue: 1,
        duration: wholeFall * (1 - from),
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
        isInteraction: false,
      }).start(({ finished }) => finished && run(0));
    };
    run(start);
    return () => fall.stopAnimation();
  }, [fall, start, reducedMotion]);

  const translateY = fall.interpolate({
    inputRange: [0, 1],
    outputRange: [-glyphs.length * ROW, screenHeight],
  });

  return (
    <Animated.View style={[styles.strand, { left: x, transform: [{ translateY }] }]}>
      {glyphs.map((glyph, row) => (
        <Text key={row} style={[styles.glyph, { opacity: glyphOpacity(row, glyphs.length) }]}>
          {glyph}
        </Text>
      ))}
    </Animated.View>
  );
}

/** Mostly 0s and 1s, with a few of the site's code symbols mixed in. */
function randomGlyph() {
  if (Math.random() < 0.8) return Math.random() < 0.5 ? '0' : '1';
  return SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
}

/** The lowest glyph leads and is brightest; the ones above it fade out. */
function glyphOpacity(row: number, count: number) {
  return row === count - 1 ? 0.6 : 0.3 * ((row + 1) / count);
}

const styles = StyleSheet.create({
  rain: { ...StyleSheet.absoluteFill, overflow: 'hidden', pointerEvents: 'none' },
  strand: { position: 'absolute', top: 0, width: COLUMN },
  glyph: {
    height: ROW,
    lineHeight: ROW,
    fontSize: 11,
    textAlign: 'center',
    color: colors.heading,
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
  },
});
