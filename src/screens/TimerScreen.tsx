import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { placeOnCircuit } from '../game/circuit.ts';
import type { Session } from '../game/save.ts';
import { CircuitScreen } from '../ui/CircuitScreen';
import { Body, Button, Title } from '../ui/components';
import { colors, fonts } from '../ui/theme';

type Props = {
  room: number;
  session: Session;
  onTimeUp: () => void;
  onStopEarly: () => void;
};

export function TimerScreen({ room, session, onTimeUp, onStopEarly }: Props) {
  const { index } = placeOnCircuit(room);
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
    <CircuitScreen current={index} focused={index} charging>
      <Title>Charging the door</Title>
      <Text style={styles.time}>{formatTime(session.endsAt - now)}</Text>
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

function formatTime(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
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
