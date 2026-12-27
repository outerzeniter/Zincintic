import { type ReactNode, useEffect, useState } from 'react';
import { Pressable, type PressableProps, StyleSheet } from 'react-native';

import { playSound } from '../../sound/player';
import type { SoundName } from '../../sound/sounds';
import { Frame } from './Frame';
import { HoverContext } from './hover';
import { colors } from './theme';

type Props = Omit<PressableProps, 'children'> & {
  children?: ReactNode;
  /** Null for something that already makes its own sound, such as a card. */
  sound?: SoundName | null;
  /** For a button without a Frame inside: it gets a glitching outline while you point at it. */
  outlined?: boolean;
};

/**
 * Anything that can be pressed. It makes a sound, and glitches while a mouse is over it or a finger is
 * on it, so use it instead of Pressable.
 */
export function Press({ sound = 'soft', outlined = false, disabled, onPress, children, ...props }: Props) {
  const [hovered, setHovered] = useState(false);
  const [held, setHeld] = useState(false);
  // A button that switches off while you hold it never hears that you let go.
  useEffect(() => {
    if (disabled) setHeld(false);
  }, [disabled]);
  const active = !disabled && (hovered || held);
  return (
    <Pressable
      {...props}
      disabled={disabled}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onPressIn={() => setHeld(true)}
      onPressOut={() => setHeld(false)}
      onPress={
        onPress &&
        ((event) => {
          if (sound) playSound(sound);
          onPress(event);
        })
      }
    >
      <HoverContext.Provider value={active}>
        {children}
        {outlined && active && <Frame color={colors.accent} fill="none" style={styles.outline} />}
      </HoverContext.Provider>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Just outside the button's own border.
  outline: { position: 'absolute', top: -5, right: -5, bottom: -5, left: -5, pointerEvents: 'none' },
});
