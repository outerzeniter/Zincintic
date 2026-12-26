import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from './theme';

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
      style={({ pressed }) => [
        styles.button,
        kind === 'primary' ? styles.primary : styles.secondary,
        (pressed || disabled) && styles.faded,
      ]}
    >
      <Text style={[styles.buttonText, kind === 'primary' && styles.primaryText]}>{label}</Text>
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
  return <View style={styles.panel}>{children}</View>;
}

/** A labelled box that stands in for artwork that hasn't been made yet. */
export function Placeholder({ label, height = 120 }: { label: string; height?: number }) {
  return (
    <View style={[styles.placeholder, { height }]}>
      <Text style={styles.placeholderText}>{label}</Text>
    </View>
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
    minHeight: 52,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: colors.accent },
  secondary: { borderWidth: 1, borderColor: colors.line },
  faded: { opacity: 0.45 },
  buttonText: { color: colors.text, fontSize: 17, fontWeight: '600', textAlign: 'center' },
  primaryText: { color: colors.onAccent },
  title: { color: colors.text, fontSize: 28, fontWeight: '700' },
  body: { color: colors.muted, fontSize: 16, lineHeight: 23 },
  panel: { backgroundColor: colors.panel, borderRadius: 12, padding: 16, gap: 12 },
  placeholder: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.line,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: { color: colors.muted, fontSize: 14 },
  health: { gap: 6 },
  healthLabel: { color: colors.text, fontSize: 15 },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.line, overflow: 'hidden' },
  fill: { height: 8, backgroundColor: colors.accent },
});
