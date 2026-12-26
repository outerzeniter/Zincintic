import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { Session } from '../game/save.ts';
import { Body, Button, Placeholder, Title } from '../ui/components';
import { colors } from '../ui/theme';

type Props = { session: Session; onTimeUp: () => void; onStopEarly: () => void };

export function TimerScreen({ session, onTimeUp, onStopEarly }: Props) {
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
    <View style={styles.content}>
      <Title>Charging the door</Title>
      <Placeholder label="Charging door art" height={180} />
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
    </View>
  );
}

function formatTime(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  content: { flex: 1, padding: 20, gap: 20 },
  time: {
    color: colors.accent,
    fontSize: 72,
    fontWeight: '700',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  actions: { marginTop: 'auto', gap: 12 },
});
