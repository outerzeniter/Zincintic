import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

const shapes = new Map<string, { path: string; dots: number }>();

/** One square for each filled dot. Made once for each icon. */
function shapeOf(picture: string) {
  const known = shapes.get(picture);
  if (known) return known;
  const lines = picture.trim().split('\n');
  const path = lines
    .flatMap((line, y) => [...line].map((dot, x) => (dot === '#' ? `M${x} ${y}h1v1h-1z` : '')))
    .join('');
  const shape = { path, dots: lines.length };
  shapes.set(picture, shape);
  return shape;
}

/** A small square picture made of dots, from src/art/icons.ts. */
export function DotIcon({ picture, color, size = 16 }: { picture: string; color: string; size?: number }) {
  const { path, dots } = shapeOf(picture);
  return (
    // In a View, because browsers draw a Frame's box over anything that isn't.
    <View aria-hidden>
      <Svg width={size} height={size} viewBox={`0 0 ${dots} ${dots}`}>
        <Path d={path} fill={color} />
      </Svg>
    </View>
  );
}
