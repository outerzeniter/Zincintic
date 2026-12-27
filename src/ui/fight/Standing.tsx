import { type ReactNode, useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet } from 'react-native';

import type { Tile } from '../../game/fight/board.ts';
import { useReducedMotion } from '../shared/useReducedMotion';
import { feetAt, type Floor } from './perspective';
import { GLIDE_MS } from './useGlide';

type StandingProps = {
  floor: Floor;
  tile: Tile;
  size: { width: number; height: number };
  /** Lets taps through to what is behind it. */
  untouchable?: boolean;
  children: ReactNode;
};

/** Keeps a picture upright on its tile, and slides it along when the tile changes. */
export function Standing({ floor, tile, size, untouchable, children }: StandingProps) {
  const reducedMotion = useReducedMotion();
  const tileWidth = floor.width / floor.view.columns;
  const width = tileWidth * size.width;
  const height = tileWidth * size.height;
  const { x, y, scale } = feetAt(floor, tile);
  // Scaling keeps the middle in place, so the feet are half a scaled height below it.
  const left = x - width / 2;
  const top = y - (height * scale) / 2 - height / 2;
  const at = useRef({
    left: new Animated.Value(left),
    top: new Animated.Value(top),
    scale: new Animated.Value(scale),
  }).current;

  useEffect(() => {
    const glide = (value: Animated.Value, toValue: number) =>
      Animated.timing(value, {
        toValue,
        duration: reducedMotion ? 0 : GLIDE_MS,
        easing: Easing.out(Easing.quad),
        useNativeDriver: Platform.OS !== 'web',
      });
    const animation = Animated.parallel([glide(at.left, left), glide(at.top, top), glide(at.scale, scale)]);
    animation.start();
    return () => animation.stop();
  }, [at, left, top, scale, reducedMotion]);

  return (
    <Animated.View
      style={[
        styles.standing,
        {
          width,
          height,
          // Whoever is nearer covers whoever is behind.
          zIndex: tile.row + 1,
          pointerEvents: untouchable ? 'none' : 'box-none',
          transform: [{ translateX: at.left }, { translateY: at.top }, { scale: at.scale }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  standing: { position: 'absolute', left: 0, top: 0 },
});
