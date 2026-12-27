import { memo, useMemo, useState } from 'react';
import { Platform, type StyleProp, StyleSheet, Text, type TextStyle, View, type ViewStyle } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

import { type Art, type Tint, TINTS, type Tints } from '../art/art.ts';
import { silhouette } from './silhouette.ts';
import { colors } from './theme';
import { useArtFrame } from './useArtFrame';

/** Width of one character compared to the font size, in the fonts below. */
export const CHARACTER_WIDTH = 0.602;
export const LINE_HEIGHT = 1.18;
/** The style of text art, on every phone and in the browser. */
export const MONOSPACE = {
  // Only the web preview knows this value; it keeps the spaces in the art.
  whiteSpace: Platform.OS === 'web' ? 'pre' : undefined,
  fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
} as TextStyle;
/** Art with less room than this isn't drawn. Android crashes on text with a size of 0. */
const SMALLEST = 1;
/** Room for the line around a body. */
const EDGE = 4;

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
  /** Fills the shape of the art and draws a line around it, so it stands out from what is behind it. */
  body?: { fill: string; edge: string };
  style?: StyleProp<ViewStyle>;
};

/** Draws text art as large as its box allows. */
export const AsciiArt = memo(function AsciiArt({
  art,
  color = colors.heading,
  animated = true,
  frame,
  maxFontSize = 14,
  body,
  style,
}: Props) {
  const [box, setBox] = useState({ width: 0, height: 0 });
  const { frames, columns, rows } = useMemo(() => layOut(art), [art]);
  const playing = useArtFrame(frames.length, animated && frame === undefined);
  const edge = body ? EDGE : 0;
  const fontSize = Math.min(
    maxFontSize,
    (box.width - 2 * edge) / (columns * CHARACTER_WIDTH),
    (box.height - 2 * edge) / (rows * LINE_HEIGHT),
  );

  const shown = frames[frame ?? playing];
  // A little spare room, so rounding can't push the last character to a new line.
  const width = columns * CHARACTER_WIDTH * fontSize + 4;
  const height = rows * fontSize * LINE_HEIGHT;
  const shape = useMemo(
    () =>
      body && fontSize >= SMALLEST
        ? silhouette(shown.lines, CHARACTER_WIDTH * fontSize, LINE_HEIGHT * fontSize)
        : null,
    [body, shown, fontSize],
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
      {body && shape && (
        <Svg
          width={width + 2 * EDGE}
          height={height + 2 * EDGE}
          style={[styles.body, { marginLeft: -width / 2 - EDGE, marginTop: -height / 2 - EDGE }]}
        >
          <G x={EDGE} y={EDGE}>
            <Path d={shape} fill={colors.background} stroke={colors.background} strokeWidth={7} strokeLinejoin="round" />
            <Path d={shape} fill={body.edge} stroke={body.edge} strokeWidth={3} strokeLinejoin="round" />
            <Path d={shape} fill={body.fill} />
          </G>
        </Svg>
      )}
      {fontSize >= SMALLEST && (
        <Text
          allowFontScaling={false}
          style={[
            styles.art,
            body && styles.bold,
            {
              color,
              fontSize,
              lineHeight: fontSize * LINE_HEIGHT,
              width,
            },
          ]}
        >
          {shown.runs.map(({ text, tint }, index) =>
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
    frames: trimmed.map((lines) => ({
      lines,
      runs: colorRuns(lines.map((line) => line.padEnd(columns)).join('\n'), tints),
    })),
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
  body: { position: 'absolute', left: '50%', top: '50%' },
  bold: { fontWeight: 'bold' },
  art: MONOSPACE,
});
