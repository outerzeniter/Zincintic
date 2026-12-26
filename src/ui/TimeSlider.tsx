import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { formatMinutes, MAX_MINUTES, MIN_MINUTES, MINUTE_STEP, snapMinutes } from '../game/duration.ts';
import { Button } from './components';
import { Frame } from './Frame';
import { colors, fonts } from './theme';

type Props = {
  minutes: number;
  /** What the chosen time earns, such as "90 parts". */
  earns: string;
  onChange: (minutes: number) => void;
};

const HANDLE = 26;
const LABEL = 'Study time';

/** A bar to drag for the study time, with buttons at both ends for one step at a time. */
export function TimeSlider({ minutes, earns, onChange }: Props) {
  const [width, setWidth] = useState(0);
  /** Where the finger went down, on the screen and on the bar. */
  const grabbed = useRef({ screen: 0, bar: 0 });
  const length = Math.max(1, width - HANDLE);
  const share = (minutes - MIN_MINUTES) / (MAX_MINUTES - MIN_MINUTES);

  const moveTo = (x: number) => {
    const at = Math.min(1, Math.max(0, (x - HANDLE / 2) / length));
    onChange(snapMinutes(MIN_MINUTES + at * (MAX_MINUTES - MIN_MINUTES)));
  };
  const step = (by: 1 | -1) => onChange(snapMinutes(minutes + by * MINUTE_STEP));

  return (
    <View style={styles.root}>
      <View style={styles.top}>
        <Text style={styles.time}>{formatMinutes(minutes)}</Text>
        <Text style={styles.earns}>{earns}</Text>
      </View>
      <View style={styles.row}>
        <Button
          small
          kind="secondary"
          label="−"
          accessibilityLabel={`${LABEL}: less`}
          disabled={minutes === MIN_MINUTES}
          onPress={() => step(-1)}
        />
        <View
          style={styles.bar}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={LABEL}
          accessibilityValue={{ min: MIN_MINUTES, max: MAX_MINUTES, now: minutes, text: formatMinutes(minutes) }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={({ nativeEvent }) =>
            step(nativeEvent.actionName === 'increment' ? 1 : -1)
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
          accessibilityLabel={`${LABEL}: more`}
          disabled={minutes === MAX_MINUTES}
          onPress={() => step(1)}
        />
      </View>
      <View style={styles.ends}>
        <Text style={styles.end}>{formatMinutes(MIN_MINUTES)}</Text>
        <Text style={styles.end}>{formatMinutes(MAX_MINUTES)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 4 },
  time: { color: colors.accent, fontFamily: fonts.heading, fontSize: 34 },
  top: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between' },
  earns: { color: colors.heading, fontFamily: fonts.heading, fontSize: 24 },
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
