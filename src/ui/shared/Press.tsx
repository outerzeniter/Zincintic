import { Pressable, type PressableProps } from 'react-native';

import { playSound } from '../../sound/player';
import type { SoundName } from '../../sound/sounds';

type Props = PressableProps & {
  /** Null for something that already makes its own sound, such as a card. */
  sound?: SoundName | null;
};

/** Anything that can be pressed. It makes a sound, so use it instead of Pressable. */
export function Press({ sound = 'soft', onPress, ...props }: Props) {
  return (
    <Pressable
      {...props}
      onPress={
        onPress &&
        ((event) => {
          if (sound) playSound(sound);
          onPress(event);
        })
      }
    />
  );
}
