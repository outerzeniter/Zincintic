import { useState } from 'react';
import { Platform, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { colors } from './theme';

/** Width of one character compared to the font size, in the fonts below. */
const CHARACTER_WIDTH = 0.602;
const LINE_HEIGHT = 1.18;
/** Art with less room than this isn't drawn. Android crashes on text with a size of 0. */
const SMALLEST = 1;

type Props = {
  art: string;
  color?: string;
  /** The art shrinks to fit its box and never gets bigger than this. */
  maxFontSize?: number;
  style?: StyleProp<ViewStyle>;
};

/** Draws text art as large as its box allows. */
export function AsciiArt({ art, color = colors.heading, maxFontSize = 14, style }: Props) {
  const [box, setBox] = useState({ width: 0, height: 0 });
  const lines = trim(art);
  const columns = Math.max(...lines.map((line) => line.length));
  const fontSize = Math.min(
    maxFontSize,
    box.width / (columns * CHARACTER_WIDTH),
    box.height / (lines.length * LINE_HEIGHT),
  );

  return (
    <View
      style={[styles.box, style]}
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      onLayout={({ nativeEvent: { layout } }) =>
        setBox({ width: layout.width, height: layout.height })
      }
    >
      {fontSize >= SMALLEST && (
        <Text
          allowFontScaling={false}
          style={[
            styles.art,
            {
              color,
              fontSize,
              lineHeight: fontSize * LINE_HEIGHT,
              // A little spare room, so rounding can't push the last character to a new line.
              width: columns * CHARACTER_WIDTH * fontSize + 4,
            },
          ]}
        >
          {lines.map((line) => line.padEnd(columns)).join('\n')}
        </Text>
      )}
    </View>
  );
}

/** Drops the empty first and last lines and any margin shared by every line. */
function trim(art: string): string[] {
  const lines = art.replace(/^\n+|\s+$/g, '').split('\n').map((line) => line.trimEnd());
  const margins = lines.filter(Boolean).map((line) => line.search(/\S/));
  return lines.map((line) => line.slice(Math.min(...margins)));
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  art: {
    // @ts-expect-error Only the web preview knows this value; it keeps the spaces in the art.
    whiteSpace: Platform.OS === 'web' ? 'pre' : undefined,
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
  },
});
