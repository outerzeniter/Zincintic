import { type ReactNode, useEffect, useState } from 'react';
import { StyleSheet, type StyleProp, View, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { jaggedOutline } from './jagged';
import { colors } from './theme';
import { useReducedMotion } from './useReducedMotion';

type Props = {
  children?: ReactNode;
  color?: string;
  fill?: string;
  dashed?: boolean;
  /** Set to false for long lists, where many moving outlines would be distracting. */
  glitching?: boolean;
  style?: StyleProp<ViewStyle>;
};

type Shape = { outline: string; ghost: string | null; shift: number };

const CALM_JAG = 2;
const GLITCH_JAG = 5;
const GLITCH_FRAMES = 5;
const GLITCH_FRAME_MS = 70;

/** A box with a jagged outline that glitches for a moment every second or two. */
export function Frame({
  children,
  color = colors.line,
  fill = colors.panel,
  dashed = false,
  glitching = true,
  style,
}: Props) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [shape, setShape] = useState<Shape | null>(null);
  const moving = !useReducedMotion() && glitching;
  const { width, height } = size;

  useEffect(() => {
    if (width === 0 || height === 0) return;
    const outline = (jag: number) => jaggedOutline(width, height, jag, Math.random);
    const calm = (): Shape => ({ outline: outline(CALM_JAG), ghost: null, shift: 0 });
    setShape(calm());
    if (!moving) return;

    let timer: ReturnType<typeof setTimeout>;
    const step = (framesLeft: number) => {
      if (framesLeft === 0) {
        setShape(calm());
        timer = setTimeout(step, 700 + Math.random() * 1800, GLITCH_FRAMES);
        return;
      }
      setShape({
        outline: outline(GLITCH_JAG),
        ghost: outline(GLITCH_JAG),
        shift: Math.random() < 0.5 ? -3 : 3,
      });
      timer = setTimeout(step, GLITCH_FRAME_MS, framesLeft - 1);
    };
    timer = setTimeout(step, Math.random() * 2000, GLITCH_FRAMES);
    return () => clearTimeout(timer);
  }, [width, height, moving]);

  return (
    <View
      style={style}
      onLayout={({ nativeEvent: { layout } }) =>
        setSize({ width: layout.width, height: layout.height })
      }
    >
      {shape && (
        <View style={[StyleSheet.absoluteFill, styles.outline]}>
          <Svg width={width} height={height}>
            {shape.ghost && (
              <Path
                d={shape.ghost}
                x={shape.shift}
                fill="none"
                stroke={colors.heading}
                strokeOpacity={0.6}
              />
            )}
            <Path
              d={shape.outline}
              fill={fill}
              stroke={color}
              strokeWidth={1.5}
              strokeDasharray={dashed ? '7 5' : undefined}
            />
          </Svg>
        </View>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  outline: { pointerEvents: 'none' },
});
