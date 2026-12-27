import { useEffect, useState } from 'react';
import { StyleSheet, Text, type TextStyle, View } from 'react-native';

import { colors, fonts } from './theme';
import { useReducedMotion } from './useReducedMotion';

const SCRAMBLE = '<>/\\{}[]=+*#$&01';
const FRAME_MS = 70;

type Look = { text: string; shift: number; torn: boolean };

type Props = {
  children: string;
  size?: number;
  color?: string;
  /** The letters are scrambled at first, and settle one after another in this time. */
  settleMs?: number;
};

/** Big words that arrive scrambled and keep glitching. */
export function GlitchText({ children: words, size = 34, color = colors.heading, settleMs = 900 }: Props) {
  const still = useReducedMotion();
  const [look, setLook] = useState<Look>({ text: '', shift: 0, torn: false });

  useEffect(() => {
    if (still) return setLook({ text: words, shift: 0, torn: false });
    const started = Date.now();
    let calmUntil = 0;
    const frames = setInterval(() => {
      const now = Date.now();
      const settled = Math.floor(((now - started) / settleMs) * words.length);
      const arriving = settled < words.length;
      if (!arriving && now < calmUntil) return;
      const torn = arriving || Math.random() < 0.7;
      // Out of a glitch, it holds still for a moment.
      if (!torn) calmUntil = now + 200 + Math.random() * 700;
      const text = [...words]
        .map((letter, index) => {
          const loose = index >= settled || (torn && Math.random() < 0.06);
          return letter !== ' ' && loose ? SCRAMBLE[Math.floor(Math.random() * SCRAMBLE.length)] : letter;
        })
        .join('');
      setLook({ text, shift: torn ? Math.round(Math.random() * 10 - 5) : 0, torn });
    }, FRAME_MS);
    return () => clearInterval(frames);
  }, [words, settleMs, still]);

  const base: TextStyle = { fontSize: size, lineHeight: size * 1.2 };
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={words}>
      {look.torn && (
        <>
          <Text style={[styles.text, styles.ghost, base, { color: colors.accent, left: look.shift, top: 2 }]}>{look.text}</Text>
          <Text style={[styles.text, styles.ghost, base, { color: colors.danger, left: -look.shift, top: -2 }]}>{look.text}</Text>
        </>
      )}
      <Text style={[styles.text, base, { color }]}>{look.text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  text: { fontFamily: fonts.heading, textAlign: 'center' },
  ghost: { ...StyleSheet.absoluteFill, opacity: 0.55 },
});
