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
  onStopEarly: () => void;
};

export function TimerScreen({ save, session, onTimeUp, onStopEarly }: Props) {
  const task = save.tasks.find(({ id }) => id === save.taskId);
  const studying = [save.subject, task?.title].filter(Boolean).join(', ');
  const [now, setNow] = useState(Date.now);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= session.endsAt) onTimeUp();
    }, 250);
    return () => clearInterval(timer);
  }, [session, onTimeUp]);

  return (
    <CircuitScreen
      circuit={circuitById(save.circuit)}
      cleared={save.progress[save.circuit].cleared}
      current={save.room}
      focused={save.room}
      charging
    >
      <Title>Charging the door</Title>
      <Text style={styles.time}>{formatClock(session.endsAt - now)}</Text>
      {studying && <Body>Studying: {studying}</Body>}
      <Body>Put your phone face down. The door opens when the timer ends.</Body>
      <View style={styles.actions}>
        {confirming ? (
          <>
            <Body>Stop now? This session won't charge the door.</Body>
            <Button label="Keep studying" onPress={() => setConfirming(false)} />
            <Button label="Stop studying" kind="secondary" onPress={onStopEarly} />
          </>
        ) : (
          <Button label="Stop early" kind="secondary" onPress={() => setConfirming(true)} />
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
