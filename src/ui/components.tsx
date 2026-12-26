import { type ComponentProps, type ReactNode, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Frame } from './Frame';
import { colors, fonts } from './theme';

type ButtonProps = {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary';
  /** A shorter button for use inside panels and rows. */
  small?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
};

export function Button({
  label,
  onPress,
  kind = 'primary',
  small = false,
  disabled = false,
  accessibilityLabel,
}: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => (pressed || disabled) && styles.faded}
    >
      <Frame
        color={kind === 'primary' ? colors.accent : colors.line}
        fill={kind === 'primary' ? colors.accentFill : colors.background}
        glitching={!disabled && !small}
        style={small ? styles.smallButton : styles.button}
      >
        <Text
          style={[
            styles.buttonText,
            small && styles.smallButtonText,
            kind === 'primary' && styles.primaryText,
          ]}
        >
          {label}
        </Text>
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

export function Heading({ children }: { children: ReactNode }) {
  return (
    <Text accessibilityRole="header" style={styles.heading}>
      {children}
    </Text>
  );
}

export function Name({ children }: { children: ReactNode }) {
  return <Text style={styles.name}>{children}</Text>;
}

export function Body({ children }: { children: ReactNode }) {
  return <Text style={styles.body}>{children}</Text>;
}

/** Quieter text for details. */
export function Note({ children }: { children: ReactNode }) {
  return <Text style={styles.note}>{children}</Text>;
}

export function Panel({ children, highlight }: { children: ReactNode; highlight?: boolean }) {
  return (
    <Frame color={highlight ? colors.accent : colors.line} glitching={highlight} style={styles.panel}>
      {children}
    </Frame>
  );
}

/** A labelled box that stands in for artwork that hasn't been made yet. */
export function Placeholder({ label, height = 120 }: { label: string; height?: number }) {
  return (
    <Frame dashed fill="none" glitching={false} style={[styles.placeholder, { height }]}>
      <Text style={styles.note}>{label}</Text>
    </Frame>
  );
}

type ChoiceRowProps<T extends string> = {
  label: string;
  options: { id: T; name: string }[];
  selected: T | null;
  onSelect: (id: T) => void;
};

/** A row of boxes where one is chosen. It wraps when the names don't fit. */
export function ChoiceRow<T extends string>({ label, options, selected, onSelect }: ChoiceRowProps<T>) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.row}>
      {options.map(({ id, name }) => {
        const chosen = id === selected;
        return (
          <Pressable
            key={id}
            accessibilityRole="radio"
            accessibilityState={{ checked: chosen }}
            onPress={() => onSelect(id)}
            style={styles.choice}
          >
            <Frame
              color={chosen ? colors.accent : colors.line}
              fill={chosen ? colors.accentFill : colors.background}
              glitching={chosen}
              style={styles.choiceFrame}
            >
              <Text style={[styles.choiceText, chosen && styles.primaryText]}>{name}</Text>
            </Frame>
          </Pressable>
        );
      })}
    </View>
  );
}

type StepperProps = {
  label: string;
  /** What to show between the buttons. */
  value: string;
  onStep: (by: 1 | -1) => void;
  canGoDown?: boolean;
  canGoUp?: boolean;
};

export function Stepper({ label, value, onStep, canGoDown = true, canGoUp = true }: StepperProps) {
  return (
    <View style={styles.stepper}>
      <View style={styles.grow}>
        <Body>
          {label}: {value}
        </Body>
      </View>
      <Button
        small
        kind="secondary"
        label="−"
        accessibilityLabel={`${label}: less`}
        disabled={!canGoDown}
        onPress={() => onStep(-1)}
      />
      <Button
        small
        kind="secondary"
        label="+"
        accessibilityLabel={`${label}: more`}
        disabled={!canGoUp}
        onPress={() => onStep(1)}
      />
    </View>
  );
}

type FieldProps = ComponentProps<typeof TextInput> & { label: string; unit?: string; big?: boolean };

/** A text field. Its outline lights up while it is being edited. */
export function Field({ label, unit, big = false, ...input }: FieldProps) {
  const [editing, setEditing] = useState(false);
  return (
    <Frame
      color={editing || big ? colors.accent : colors.line}
      fill={editing ? colors.accentFill : colors.panel}
      glitching={editing || big}
      style={styles.field}
    >
      <TextInput
        accessibilityLabel={label}
        placeholder={big ? undefined : label}
        placeholderTextColor={colors.muted}
        selectionColor={colors.accent}
        {...input}
        onFocus={() => setEditing(true)}
        onBlur={() => setEditing(false)}
        style={[styles.input, big && styles.bigInput]}
      />
      {unit && <Text style={styles.unit}>{unit}</Text>}
    </Frame>
  );
}

export function Meter({ value, max }: { value: number; max: number }) {
  return (
    <View style={styles.meter}>
      <View style={[styles.meterFill, { width: `${max > 0 ? (value / max) * 100 : 0}%` }]} />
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
  smallButton: {
    minWidth: 48,
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  faded: { opacity: 0.45 },
  buttonText: { color: colors.text, fontFamily: fonts.bold, fontSize: 17, textAlign: 'center' },
  smallButtonText: { fontSize: 15 },
  primaryText: { color: colors.accent, fontFamily: fonts.bold },
  title: {
    color: colors.heading,
    fontFamily: fonts.heading,
    fontSize: 28,
    textShadowColor: colors.heading,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  heading: { color: colors.heading, fontFamily: fonts.heading, fontSize: 20, marginTop: 8 },
  name: { color: colors.text, fontFamily: fonts.bold, fontSize: 17 },
  body: { color: colors.text, fontFamily: fonts.body, fontSize: 16, lineHeight: 23 },
  note: { color: colors.muted, fontFamily: fonts.body, fontSize: 14, lineHeight: 20 },
  panel: { padding: 18, gap: 8 },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  choice: { flexGrow: 1 },
  choiceFrame: {
    minHeight: 48,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceText: { color: colors.text, fontFamily: fonts.body, fontSize: 15 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  grow: { flex: 1 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 6,
  },
  input: {
    position: 'relative',
    flex: 1,
    minHeight: 48,
    padding: 0,
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 16,
    // The frame shows focus, so the browser's own white outline isn't needed.
    outlineStyle: 'solid',
    outlineWidth: 0,
  },
  bigInput: {
    flex: 0,
    width: 96,
    minHeight: 56,
    color: colors.accent,
    fontFamily: fonts.heading,
    fontSize: 40,
    textAlign: 'center',
  },
  unit: { color: colors.text, fontFamily: fonts.body, fontSize: 18 },
  meter: { height: 8, backgroundColor: '#0d2412', borderWidth: 1, borderColor: colors.line },
  meterFill: { height: '100%', backgroundColor: colors.heading },
});
