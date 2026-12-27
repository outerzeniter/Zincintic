import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Frame } from './Frame';
import { Press } from './Press';
import { colors } from './theme';

type Props = { icon: string; label: string; primary?: boolean; onPress: () => void };

/** A square button with a line drawing, 24 by 24 units. */
export function IconButton({ icon, label, primary = false, onPress }: Props) {
  return (
    <Press
      sound="open"
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <Frame
        color={primary ? colors.accent : colors.line}
        fill={primary ? colors.accentFill : colors.background}
        style={styles.box}
      >
        <View>
          <Svg width={26} height={26} viewBox="0 0 24 24">
            <Path
              d={icon}
              fill="none"
              stroke={primary ? colors.accent : colors.text}
              strokeWidth={1.6}
              strokeLinejoin="round"
            />
          </Svg>
        </View>
      </Frame>
    </Press>
  );
}

const styles = StyleSheet.create({
  box: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.45 },
});
