import { type ReactNode, useEffect, useId, useState } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { ClipPath, Defs, Path, Rect } from 'react-native-svg';

import { useHover } from './hover';
import { jaggedOutline } from './jagged';
import { colors } from './theme';
import { useReducedMotion } from './useReducedMotion';

type Props = {
  children?: ReactNode;
  color?: string;
  fill?: string;
  dashed?: boolean;
  /** Set to false for long lists, where many moving outlines would be distracting. */
  glitching?: boolean | 'lightly';
  /** Shown at the top, on a bar of the outline's color that is part of its shape. */
  header?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

type Shape = { outline: string; ghost: string | null; shift: number };

const CALM_JAG = 2;
const GLITCH_JAG = 5;
const LIGHT_JAG = 3;
const GLITCH_FRAMES = 5;
const LIGHT_FRAMES = 2;
const GLITCH_FRAME_MS = 70;
/** Slower, because it goes on for as long as you point at it. */
const HOVER_FRAME_MS = 95;

/** A box with a jagged outline that glitches for a moment every second or two, and all the time in a button you point at. */
export function Frame({
  children,
  color = colors.line,
  fill = colors.panel,
  dashed = false,
  glitching = true,
  header,
  style,
}: Props) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [headerBottom, setHeaderBottom] = useState(0);
  const clip = useId();
  const [shape, setShape] = useState<Shape | null>(null);
  const hovered = useHover();
  const moving = !useReducedMotion() && (glitching !== false || hovered);
  const light = glitching === 'lightly';
  const { width, height } = size;

  useEffect(() => {
    if (width === 0 || height === 0) return;
    const outline = (jag: number) => jaggedOutline(width, height, jag, Math.random);
    const calm = (): Shape => ({ outline: outline(CALM_JAG), ghost: null, shift: 0 });
    const glitch = (): Shape => ({
      outline: outline(GLITCH_JAG),
      ghost: outline(GLITCH_JAG),
      shift: Math.random() < 0.5 ? -3 : 3,
    });
    if (moving && hovered) {
      setShape(glitch());
      const glitches = setInterval(() => setShape(glitch()), HOVER_FRAME_MS);
      return () => clearInterval(glitches);
    }
    setShape(calm());
    if (!moving) return;

    const frames = light ? LIGHT_FRAMES : GLITCH_FRAMES;
    let timer: ReturnType<typeof setTimeout>;
    const step = (framesLeft: number) => {
      if (framesLeft === 0) {
        setShape(calm());
        timer = setTimeout(step, (700 + Math.random() * 1800) * (light ? 3 : 1), frames);
        return;
      }
      setShape(light ? { outline: outline(LIGHT_JAG), ghost: null, shift: 0 } : glitch());
      timer = setTimeout(step, GLITCH_FRAME_MS, framesLeft - 1);
    };
    timer = setTimeout(step, Math.random() * 2000, frames);
    return () => clearTimeout(timer);
  }, [width, height, moving, light, hovered]);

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
            <Path d={shape.outline} fill={fill} />
            {header && (
              <>
                <Defs>
                  <ClipPath id={clip}>
                    <Rect width={width} height={headerBottom} />
                  </ClipPath>
                </Defs>
                <Path d={shape.outline} fill={color} clipPath={`url(#${clip})`} />
              </>
            )}
            <Path
              d={shape.outline}
              fill="none"
              stroke={color}
              strokeWidth={1.5}
              strokeDasharray={dashed ? '7 5' : undefined}
            />
          </Svg>
        </View>
      )}
      {header && (
        <View onLayout={({ nativeEvent: { layout } }) => setHeaderBottom(layout.y + layout.height)}>{header}</View>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  outline: { pointerEvents: 'none' },
});
