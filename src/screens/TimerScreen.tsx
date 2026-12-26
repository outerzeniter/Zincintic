import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { circuitById } from '../game/circuits.ts';
import { formatClock } from '../game/duration.ts';
import type { Save, Session } from '../game/save.ts';
import { CircuitScreen } from '../ui/CircuitScreen';
import { Body, Button, Title } from '../ui/components';
import { colors, fonts } from '../ui/theme';

type Props = {
  save: Save;
  session: Session;
  onTimeUp: () => void;
  onPause: () => void;
  onResume: () => void;
  onStopEarly: () => void;
};

export function TimerScreen({ save, session, onTimeUp, onPause, onResume, onStopEarly }: Props) {
  const task = save.tasks.find(({ id }) => id === save.taskId);
  const studying = [save.subject, task?.title].filter(Boolean).join(', ');
  const [now, setNow] = useState(Date.now);
  const [confirming, setConfirming] = useState(false);

  const { endsAt, pausedAt, pausesLeft } = session;

  useEffect(() => {
    if (pausedAt) return;
    setNow(Date.now());
    const timer = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= endsAt) onTimeUp();
    }, 250);
    return () => clearInterval(timer);
  }, [endsAt, pausedAt, onTimeUp]);

  return (
    <CircuitScreen
      circuit={circuitById(save.circuit)}
      cleared={save.progress[save.circuit].cleared}
      current={save.room}
      focused={save.room}
      charging={!pausedAt}
    >
      <Title>{pausedAt ? 'Paused' : 'Charging the door'}</Title>
      <Text style={styles.time}>{formatClock(endsAt - (pausedAt ?? now))}</Text>
      {studying && <Body>Studying: {studying}</Body>}
      <Body>
        {pausedAt
          ? 'The timer waits for you, and your blocked apps are open until you resume.'
          : 'Put your phone face down. The door opens when the timer ends.'}
      </Body>
      <View style={styles.actions}>
        {confirming ? (
          <>
            <Body>Stop now? This session won't charge the door.</Body>
            <Button label="Keep studying" onPress={() => setConfirming(false)} />
            <Button label="Stop studying" kind="secondary" onPress={onStopEarly} />
          </>
        ) : (
          <>
            {pausedAt ? (
              <Button label="Resume" onPress={onResume} />
            ) : (
              <Button
                label={pausesLeft > 0 ? `Pause (${pausesLeft} left)` : 'No pauses left'}
                disabled={pausesLeft === 0}
                onPress={onPause}
              />
            )}
            <Button label="Stop early" kind="secondary" onPress={() => setConfirming(true)} />
          </>
        )}
      </View>
    </CircuitScreen>
  );
}

const styles = StyleSheet.create({
  time: {
    color: colors.accent,
    fontFamily: fonts.heading,
    fontSize: 72,
    lineHeight: 80,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  actions: { marginTop: 'auto', gap: 12 },
});
