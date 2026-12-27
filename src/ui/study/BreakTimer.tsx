import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { colors, fonts } from '../shared/theme';

/**
 * Counts down the break in whole minutes, so nothing ticks during a fight. It only reminds: a
 * fight is never cut off.
 */
export function BreakTimer({ endsAt }: { endsAt: number | null }) {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (endsAt === null) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [endsAt]);

  if (endsAt === null) return null;
  const minutes = Math.ceil((endsAt - now) / 60_000);
  return (
    <Text style={[styles.text, minutes <= 0 && styles.over]}>
      {minutes > 0 ? `Break: ${minutes} min` : 'Break over'}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: { color: colors.muted, fontFamily: fonts.bold, fontSize: 15 },
  over: { color: colors.danger },
});
