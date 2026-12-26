import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { formatClock } from '../game/duration.ts';
import { colors, fonts } from './theme';

/** Counts down the break. It only reminds: a fight is never cut off. */
export function BreakTimer({ endsAt }: { endsAt: number | null }) {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (endsAt === null) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [endsAt]);

  if (endsAt === null) return null;
  const left = endsAt - now;
  return (
    <Text style={[styles.text, left <= 0 && styles.over]}>
      {left > 0 ? `Break ${formatClock(left)}` : 'Break over'}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: { color: colors.muted, fontFamily: fonts.bold, fontSize: 15 },
  over: { color: colors.danger },
});
