import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Platform, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { TINTS } from '../../art/art.ts';
import { EFFECT_ART } from '../../art/effects.ts';
import { AsciiArt } from '../shared/AsciiArt';
import { colors, fonts } from '../shared/theme';
import type { Body, Hit, Scene } from './scenes';
import { SCENE_FRAMES, SCENE_MS } from './useBattle';

type Props = {
  /** Whose body this is. */
  body: Body;
  playing: { scene: Scene; id: number } | null;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

const LUNGE = 18;
const SHAKE = 7;

/** Someone in a fight: they lunge when they attack, shake when they are hurt, and effects play over them. */
export function Fighter({ body, playing, children, style }: Props) {
  const moved = useRef(new Animated.Value(0)).current;
  const hit = playing?.scene.hits.find(({ on }) => on === body);
  const attacks = playing?.scene.actor === body && playing.scene.hits.some(({ on }) => on !== body);
  const hurt = (hit?.change ?? 0) < 0;
  const id = playing?.id;

  useEffect(() => {
    moved.setValue(0);
    if (!attacks && !hurt) return;
    const animation = Animated.timing(moved, {
      toValue: 1,
      duration: SCENE_MS * 0.8,
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [id, attacks, hurt, moved]);

  const transform = attacks
    ? // The player stands in front of the enemies, so they lunge the other way.
      [{ translateY: moved.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, body === 'you' ? -LUNGE : LUNGE, 0] }) }]
    : hurt
      ? [{ translateX: moved.interpolate({ inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1], outputRange: [0, -SHAKE, SHAKE, -SHAKE, SHAKE, 0] }) }]
      : [];

  return (
    <View style={style}>
      <Animated.View style={[styles.body, { transform }]}>{children}</Animated.View>
      {hit && <Effect key={id} hit={hit} />}
    </View>
  );
}

/** Plays once, with the health it changed. */
export function Effect({ hit: { effect, change } }: { hit: Omit<Hit, 'on'> }) {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    const timer = setInterval(
      () => setFrame((now) => Math.min(now + 1, SCENE_FRAMES - 1)),
      SCENE_MS / SCENE_FRAMES,
    );
    return () => clearInterval(timer);
  }, []);

  return (
    <View style={styles.effect}>
      <AsciiArt
        art={EFFECT_ART[effect]}
        color={EFFECT_ART[effect].color}
        frame={frame}
        maxFontSize={22}
        style={StyleSheet.absoluteFill}
      />
      {change !== 0 && (
        <Text style={[styles.change, change > 0 && styles.healed]}>
          {change > 0 ? `+${change}` : `−${-change}`}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flexGrow: 1 },
  effect: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
  },
  change: {
    color: colors.danger,
    fontFamily: fonts.heading,
    fontSize: 30,
    textShadowColor: colors.background,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  healed: { color: TINTS.heal },
});
