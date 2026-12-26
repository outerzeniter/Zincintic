import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Frame } from './Frame';
import { colors, fonts } from './theme';

type ButtonProps = {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary';
  disabled?: boolean;
};

export function Button({ label, onPress, kind = 'primary', disabled = false }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => (pressed || disabled) && styles.faded}
    >
      <Frame
        color={kind === 'primary' ? colors.accent : colors.line}
        fill={kind === 'primary' ? colors.accentFill : colors.background}
        glitching={!disabled}
        style={styles.button}
      >
        <Text style={[styles.buttonText, kind === 'primary' && styles.primaryText]}>{label}</Text>
      </Frame>
    </Pressable>
  );
}

export function Title({ children }: { children: ReactNode }) {
  return (
    <Text accessibilityRole="header" style={styles.title}>
      {children}
    </Text>
  );
}

export function Body({ children }: { children: ReactNode }) {
  return <Text style={styles.body}>{children}</Text>;
}

export function Panel({ children }: { children: ReactNode }) {
  return <Frame style={styles.panel}>{children}</Frame>;
}

/** A labelled box that stands in for artwork that hasn't been made yet. */
export function Placeholder({ label, height = 120 }: { label: string; height?: number }) {
  return (
    <Frame dashed fill="none" style={[styles.placeholder, { height }]}>
      <Text style={styles.placeholderText}>{label}</Text>
    </Frame>
  );
}

export function HealthBar({ label, value, max }: { label: string; value: number; max: number }) {
  return (
    <View style={styles.health}>
      <Text style={styles.healthLabel}>
        {label}: {value} / {max}
      </Text>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${(value / max) * 100}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 56,
    paddingHorizontal: 20,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  faded: { opacity: 0.45 },
  buttonText: { color: colors.text, fontFamily: fonts.bold, fontSize: 17, textAlign: 'center' },
  primaryText: { color: colors.accent },
  title: {
    color: colors.heading,
    fontFamily: fonts.heading,
    fontSize: 28,
    textShadowColor: colors.heading,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  body: { color: colors.text, fontFamily: fonts.body, fontSize: 16, lineHeight: 23 },
  panel: { padding: 18, gap: 12 },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  placeholderText: { color: colors.muted, fontFamily: fonts.body, fontSize: 14 },
  health: { gap: 6 },
  healthLabel: { color: colors.text, fontFamily: fonts.bold, fontSize: 15 },
  track: { height: 8, backgroundColor: colors.line, overflow: 'hidden' },
  fill: { height: 8, backgroundColor: colors.heading },
});
