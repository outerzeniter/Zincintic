import { memo, useMemo, useState } from 'react';
import { Platform, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { type Art, type Tint, TINTS, type Tints } from '../art/art.ts';
import { colors } from './theme';
import { useArtFrame } from './useArtFrame';

/** Width of one character compared to the font size, in the fonts below. */
const CHARACTER_WIDTH = 0.602;
const LINE_HEIGHT = 1.18;
/** Art with less room than this isn't drawn. Android crashes on text with a size of 0. */
const SMALLEST = 1;

type Props = {
  /** A plain picture, or one with frames and colors. */
  art: string | Art;
  color?: string;
  /** Set to false for long lists of pictures, where movement would be distracting. */
  animated?: boolean;
  /** Shows this frame instead of playing them in a loop. */
  frame?: number;
  /** The art shrinks to fit its box and never gets bigger than this. */
  maxFontSize?: number;
  style?: StyleProp<ViewStyle>;
};

/** Draws text art as large as its box allows. */
export const AsciiArt = memo(function AsciiArt({
  art,
  color = colors.heading,
  animated = true,
  frame,
  maxFontSize = 14,
  style,
}: Props) {
  const [box, setBox] = useState({ width: 0, height: 0 });
  const { frames, columns, rows } = useMemo(() => layOut(art), [art]);
  const playing = useArtFrame(frames.length, animated && frame === undefined);
  const fontSize = Math.min(
    maxFontSize,
    box.width / (columns * CHARACTER_WIDTH),
    box.height / (rows * LINE_HEIGHT),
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
          {frames[frame ?? playing].map(({ text, tint }, index) =>
            tint ? (
              <Text key={index} style={{ color: TINTS[tint] }}>
                {text}
              </Text>
            ) : (
              text
            ),
          )}
        </Text>
      )}
    </View>
  );
});

type Run = { text: string; tint: Tint | undefined };

function layOut(art: string | Art) {
  const { frames, tints } = typeof art === 'string' ? { frames: [art], tints: undefined } : art;
  const trimmed = trim(frames);
  const columns = Math.max(...trimmed.flat().map((line) => line.length));
  return {
    columns,
    rows: Math.max(...trimmed.map((lines) => lines.length)),
    frames: trimmed.map((lines) =>
      colorRuns(lines.map((line) => line.padEnd(columns)).join('\n'), tints),
    ),
  };
}

/** Splits a picture into pieces that each have one color. */
function colorRuns(text: string, tints: Tints = {}): Run[] {
  const entries = Object.entries(tints) as [Tint, string][];
  const runs: Run[] = [];
  for (const character of text) {
    const tint = entries.find(([, characters]) => characters.includes(character))?.[0];
    const last = runs.at(-1);
    // Spaces have no color, so they never need a piece of their own.
    if (last && (last.tint === tint || /\s/.test(character))) last.text += character;
    else runs.push({ text: character, tint });
  }
  return runs;
}

/** Drops the first and last line break, and any margin shared by every line of every frame. */
function trim(frames: string[]): string[][] {
  const split = frames.map((frame) =>
    frame.replace(/^\n|\n\s*$/g, '').split('\n').map((line) => line.trimEnd()),
  );
  const margins = split.flat().filter(Boolean).map((line) => line.search(/\S/));
  const margin = Math.min(...margins);
  return split.map((lines) => lines.map((line) => line.slice(margin)));
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  art: {
    // @ts-expect-error Only the web preview knows this value; it keeps the spaces in the art.
    whiteSpace: Platform.OS === 'web' ? 'pre' : undefined,
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
  },
});
