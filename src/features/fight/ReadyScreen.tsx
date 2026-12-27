import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';

import { EFFECT_ICONS } from '../../art/effectIcons.ts';
import { DOOR } from '../../art/logo.ts';
import { playSound } from '../../sound/player';
import { AsciiArt } from '../../ui/AsciiArt';
import { DotIcon } from '../../ui/DotIcon';
import { Frame } from '../../ui/Frame';
import { GlitchText } from '../../ui/GlitchText';
import { Press } from '../../ui/Press';
import { colors, fonts } from '../../ui/theme';
import { useReducedMotion } from '../../ui/useReducedMotion';

/** From the end of the timer until you can go in. */
const TRANSITION_MS = 7000;
/** When each part of it starts. */
const QUESTION_MS = 3000;

type Props = {
  /** Such as "Room 3, Surge". */
  place: string;
  onReady: () => void;
};

/** Between the timer and a fight: you walk up to the open door, and go in when you say so. */
export function ReadyScreen({ place, onReady }: Props) {
  const still = useReducedMotion();
  const [stage, setStage] = useState<'charged' | 'question' | 'ready'>('charged');
  const walk = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (still) return setStage('ready');
    playSound('ready');
    Animated.timing(walk, {
      toValue: 1,
      duration: TRANSITION_MS,
      easing: Easing.in(Easing.quad),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
    const question = setTimeout(setStage, QUESTION_MS, 'question');
    const ready = setTimeout(setStage, TRANSITION_MS, 'ready');
    return () => {
      walk.stopAnimation();
      clearTimeout(question);
      clearTimeout(ready);
    };
  }, [still, walk]);

  const scale = walk.interpolate({ inputRange: [0, 1], outputRange: [0.7, 2.6] });
  const dim = walk.interpolate({ inputRange: [0, 0.4, 1], outputRange: [1, 0.8, 0.3] });

  return (
    <View style={styles.screen}>
      <Animated.View style={[styles.door, { opacity: still ? 0.3 : dim, transform: [{ scale: still ? 2.6 : scale }] }]}>
        <AsciiArt art={DOOR} style={styles.art} />
      </Animated.View>
      <View style={styles.words}>
        <Text style={styles.place}>{place}</Text>
        {stage === 'charged' ? (
          <GlitchText key="charged" size={30} color={colors.accent}>
            Door charged
          </GlitchText>
        ) : (
          <GlitchText key="question" size={38} settleMs={1800}>
            Are you ready to fight?
          </GlitchText>
        )}
      </View>
      <View style={styles.answer}>
        {stage === 'ready' && (
          <Press
            sound="slash"
            accessibilityRole="button"
            accessibilityLabel="Yeah!!"
            onPress={onReady}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <Frame color={colors.accent} fill={colors.accentFill} style={styles.button}>
              <DotIcon picture={EFFECT_ICONS.damage} color={colors.accent} size={34} />
              <Text style={styles.yeah}>Yeah!!</Text>
            </Frame>
          </Press>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', overflow: 'hidden' },
  door: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  art: { width: 230, height: 210 },
  words: { paddingHorizontal: 24, gap: 10, minHeight: 150, justifyContent: 'center' },
  place: { color: colors.text, fontFamily: fonts.bold, fontSize: 16, textAlign: 'center' },
  // Always takes up its room, so the words don't jump when the button comes.
  answer: { height: 96, alignItems: 'center', justifyContent: 'center' },
  button: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 34, paddingVertical: 18 },
  yeah: { color: colors.accent, fontFamily: fonts.heading, fontSize: 28 },
  pressed: { opacity: 0.7, transform: [{ scale: 0.97 }] },
});
