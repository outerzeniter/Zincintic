import { Polygon } from 'react-native-svg';

import { type Tint, TINTS } from '../../art/art.ts';
import type { Tile } from '../../game/fight/board.ts';
import { colors } from '../shared/theme';
import { cornersOf, type Floor } from './perspective';

/** How dark the fog is. It drifts by going through these. */
export const FOG_SHADES = [0.16, 0.1, 0.2, 0.13];

export type Look = {
  /** How thick the fog is there, or null where you can see. */
  fog: number | null;
  /** An enemy's next move hits it. */
  danger: boolean;
  /** It is being hit right now. */
  struck: boolean;
  /** The selected prop would blast it. */
  blast: boolean;
  /** The color of a prop whose effect reaches it. */
  glow: Tint | null;
  /** Only crossed on the way when a step slides. */
  crossed: boolean;
  /** `place` is for a trap you are about to put down. */
  edge: 'step' | 'place' | 'you' | 'target' | null;
};

const LINE_COLOR = '#0f4f21';
const FOG_COLOR = '#9db8a4';

const EDGES = { step: colors.accent, place: TINTS.power, you: colors.text, target: colors.accent };

/** One tile of the floor, colored by what is going on there. */
export function FloorTile({ floor, tile, look }: { floor: Floor; tile: Tile; look: Look }) {
  const points = cornersOf(floor, tile, 0.04)
    .map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ');
  const { fog, danger, struck, blast, glow, crossed, edge } = look;
  const color = danger ? TINTS.hot : colors.heading;
  return (
    <>
      <Polygon points={points} fill={colors.background} fillOpacity={0.88} />
      <Polygon
        points={points}
        fill={struck ? TINTS.hot : color}
        fillOpacity={struck ? 0.75 : danger ? 0.3 : 0.06}
        stroke={edge ? EDGES[edge] : crossed ? EDGES.step : danger ? TINTS.hot : fog === null ? LINE_COLOR : 'none'}
        strokeWidth={edge ? 2 : 1}
        strokeDasharray={edge === 'step' || edge === 'place' ? '5 3' : crossed && !edge ? '2 7' : undefined}
      />
      {edge === 'place' && <Polygon points={points} fill={EDGES.place} fillOpacity={0.14} />}
      {fog !== null && <Polygon points={points} fill={FOG_COLOR} fillOpacity={fog} />}
      {glow && <Polygon points={points} fill={TINTS[glow]} fillOpacity={danger ? 0.08 : 0.22} />}
      {blast && <Polygon points={points} fill={TINTS.power} fillOpacity={0.4} />}
    </>
  );
}
