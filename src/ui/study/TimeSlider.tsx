import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { formatMinutes } from '../../game/study/duration.ts';
import { Button } from '../shared/components';
import { Frame } from '../shared/Frame';
import { colors, fonts } from '../shared/theme';

type Props = {
  label: string;
  minutes: number;
  min: number;
  max: number;
  /** Every stop on the bar is a multiple of this. */
  step: number;
  /** Shown next to the time, such as "90 parts". */
  note?: string;
  /** A smaller one for inside panels. */
  small?: boolean;
  onChange: (minutes: number) => void;
};

const HANDLE = 26;

/** A bar to drag for an amount of time, with buttons at both ends for one step at a time. */
export function TimeSlider({ label, minutes, min, max, step, note, small = false, onChange }: Props) {
  const [width, setWidth] = useState(0);
  /** Where the finger went down, on the screen and on the bar. */
  const grabbed = useRef({ screen: 0, bar: 0 });
  const length = Math.max(1, width - HANDLE);
  const share = (Math.min(max, minutes) - min) / (max - min);

  const change = (wanted: number) => {
    const next = Math.min(max, Math.max(min, Math.round(wanted / step) * step));
    if (next !== minutes) onChange(next);
  };
  const moveTo = (x: number) => {
    const at = Math.min(1, Math.max(0, (x - HANDLE / 2) / length));
    change(min + at * (max - min));
  };

  return (
    <View style={styles.root}>
      <View style={styles.top}>
        {small && <Text style={styles.label}>{label}</Text>}
        <Text style={[styles.time, small && styles.smallTime]}>{formatMinutes(minutes)}</Text>
        {note && <Text style={styles.note}>{note}</Text>}
      </View>
      <View style={styles.row}>
        <Button
          small
          kind="secondary"
          label="−"
          accessibilityLabel={`${label}: less`}
          disabled={minutes <= min}
          onPress={() => change(minutes - step)}
        />
        <View
          style={styles.bar}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={label}
          accessibilityValue={{ min, max, now: minutes, text: formatMinutes(minutes) }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={({ nativeEvent }) =>
            change(minutes + (nativeEvent.actionName === 'increment' ? step : -step))
          }
          onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          // Keeps the page from scrolling away while the bar is dragged.
          onResponderTerminationRequest={() => false}
          onResponderGrant={({ nativeEvent: { pageX, locationX } }) => {
            grabbed.current = { screen: pageX, bar: locationX };
            moveTo(locationX);
          }}
          onResponderMove={({ nativeEvent: { pageX } }) =>
            moveTo(grabbed.current.bar + pageX - grabbed.current.screen)
          }
        >
          <View style={styles.inside}>
            <View style={styles.track} />
            <View style={[styles.filled, { width: HANDLE / 2 + share * length }]} />
            <Frame
              color={colors.accent}
              fill={colors.accentFill}
              style={[styles.handle, { left: share * length }]}
            />
          </View>
        </View>
        <Button
          small
          kind="secondary"
          label="+"
          accessibilityLabel={`${label}: more`}
          disabled={minutes >= max}
          onPress={() => change(minutes + step)}
        />
      </View>
      <View style={styles.ends}>
        <Text style={styles.end}>{formatMinutes(min)}</Text>
        <Text style={styles.end}>{formatMinutes(max)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 4 },
  time: { color: colors.accent, fontFamily: fonts.heading, fontSize: 34 },
  top: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between' },
  smallTime: { fontSize: 22 },
  label: { color: colors.text, fontFamily: fonts.body, fontSize: 16 },
  note: { color: colors.heading, fontFamily: fonts.heading, fontSize: 24 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bar: { flex: 1, height: 52 },
  // Touches are measured from the bar itself, not from the pieces drawn on it.
  inside: { ...StyleSheet.absoluteFill, justifyContent: 'center', pointerEvents: 'none' },
  track: { height: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: '#0d2412' },
  filled: { position: 'absolute', height: 12, backgroundColor: colors.heading },
  handle: { position: 'absolute', width: HANDLE, height: 42 },
  ends: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 58 },
  end: { color: colors.muted, fontFamily: fonts.body, fontSize: 13 },
});
