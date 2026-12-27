import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { colors } from './theme';

/** Covers its parent with a fade that is clear at the top and black at the bottom edge. */
export function FadeToBlack({ from }: { from: number }) {
  return (
    <View style={[StyleSheet.absoluteFill, styles.fade]}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset={from} stopColor={colors.background} stopOpacity={0} />
            <Stop offset="0.96" stopColor={colors.background} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#fade)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({ fade: { pointerEvents: 'none' } });
