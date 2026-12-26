import { type ComponentProps, type ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';

import { TINTS } from '../art/art.ts';
import { ENEMY_ART } from '../art/enemies.ts';
import { PLAYER_ART } from '../art/player.ts';
import { PROP_ART } from '../art/props.ts';
import { COLUMNS, isSame, type Tile, TILES } from '../game/board.ts';
import { type Fight, nextMove, reachableTiles, stepCost } from '../game/fight.ts';
import { isInDanger, isNearBlast } from '../game/positions.ts';
import { type PlacedProp, propById } from '../game/props.ts';
import { AsciiArt } from './AsciiArt';
import { Fighter } from './BattleEffect';
import { cornersOf, feetAt, type Floor } from './perspective';
import { colors, fonts } from './theme';
import { useReducedMotion } from './useReducedMotion';

/** Room above the floor for the heads of whoever stands at the back. */
const HEADROOM = 62;
const MIN_HEIGHT = 224;
/** How large a picture is at the front edge, compared to the width of a tile there. */
const ENEMY_SIZE = { width: 1.6, height: 1.5 };
const BOSS_SIZE = { width: 2.3, height: 1.9 };
const PLAYER_SIZE = { width: 1.1, height: 1.25 };
const PROP_SIZE = { width: 0.95, height: 0.8 };
const GLIDE_MS = 220;

type Props = {
  fight: Fight;
  playing: ComponentProps<typeof Fighter>['playing'];
  /** The enemy that is moving right now. */
  acting: number | null;
  boss: boolean;
  selected: PlacedProp | null;
  disabled: boolean;
  onStep: (tile: Tile) => void;
  onTarget: (index: number) => void;
  onSelect: (prop: PlacedProp) => void;
};

/** The room's floor in perspective, with flat pictures standing on it. */
export function Battlefield({
  fight, playing, acting, boss, selected, disabled, onStep, onTarget, onSelect,
}: Props) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const floor: Floor = { width: size.width, top: HEADROOM, height: size.height - HEADROOM };
  const reachable = disabled ? [] : reachableTiles(fight);
  const cost = stepCost(fight);
  const standing = fight.opponents.filter(({ health }) => health > 0);

  const lookOf = (tile: Tile): Look => {
    const threats = standing.filter((opponent) => isInDanger(fight, nextMove(fight, opponent), tile));
    const actor = acting === null ? undefined : fight.opponents[acting];
    return {
      danger: threats.length > 0,
      struck: !!actor && threats.includes(actor),
      blast: !!selected && propById(selected.id).blast !== undefined && isNearBlast(selected, tile),
      edge: reachable.some((other) => isSame(other, tile))
        ? 'step'
        : isSame(tile, fight.tile)
          ? 'you'
          : isSame(tile, fight.opponents[fight.target].tile)
            ? 'target'
            : null,
    };
  };

  return (
    <View
      style={styles.root}
      onLayout={({ nativeEvent: { layout } }) => setSize({ width: layout.width, height: layout.height })}
    >
      {size.width > 0 && (
        <>
          <Svg width={size.width} height={size.height} style={StyleSheet.absoluteFill}>
            {TILES.map((tile) => (
              <FloorTile key={keyOf(tile)} floor={floor} tile={tile} look={lookOf(tile)} />
            ))}
          </Svg>

          {fight.props.map((prop) => {
            const { art, worn } = PROP_ART[prop.id];
            return (
              <Standing key={`${prop.id} ${keyOf(prop.tile)}`} floor={floor} tile={prop.tile} size={PROP_SIZE}>
                <Pressable accessible={false} style={styles.fill} onPress={() => onSelect(prop)}>
                  <AsciiArt
                    art={worn && prop.hitsLeft < propById(prop.id).hits! ? worn : art}
                    color={prop === selected ? colors.accent : colors.muted}
                    style={styles.body}
                  />
                </Pressable>
              </Standing>
            );
          })}

          {fight.opponents.map(({ enemy, health, tile }, index) => (
            <Standing key={index} floor={floor} tile={tile} size={boss ? BOSS_SIZE : ENEMY_SIZE}>
              <Pressable
                accessible={false}
                disabled={health === 0}
                style={[styles.fill, health === 0 && styles.beaten]}
                onPress={() => onTarget(index)}
              >
                <Fighter body={index} playing={playing} style={styles.fill}>
                  <AsciiArt
                    art={ENEMY_ART[enemy.id]}
                    animated={health > 0}
                    color={index === fight.target ? colors.accent : colors.heading}
                    style={styles.body}
                  />
                </Fighter>
              </Pressable>
            </Standing>
          ))}

          <Standing floor={floor} tile={fight.tile} size={PLAYER_SIZE} untouchable>
            <Fighter body="you" playing={playing} style={styles.fill}>
              <AsciiArt art={PLAYER_ART} color={colors.text} style={styles.body} />
            </Fighter>
          </Standing>

          {/* On top of the pictures, so a tile can be tapped even when someone stands in front of it. */}
          {fight.props.map((prop) => {
            const { name, text } = propById(prop.id);
            return (
              <TileButton
                key={`${prop.id} ${keyOf(prop.tile)}`}
                floor={floor}
                tile={prop.tile}
                label={`${name}, ${placeOf(prop.tile)}. ${text}`}
                selected={prop === selected}
                onPress={() => onSelect(prop)}
              />
            );
          })}
          {reachable.map((tile) => (
            <TileButton
              key={keyOf(tile)}
              floor={floor}
              tile={tile}
              label={`Step to ${placeOf(tile)}, ${cost ? `for ${cost} charge` : 'free'}`}
              onPress={() => onStep(tile)}
            >
              <Text style={styles.stepText}>{cost || 'Free'}</Text>
            </TileButton>
          ))}
        </>
      )}
    </View>
  );
}

const keyOf = ({ column, row }: Tile) => `${column},${row}`;

const placeOf = ({ column, row }: Tile) => `row ${row + 1}, column ${column + 1}`;

type Look = {
  /** An enemy's next move hits it. */
  danger: boolean;
  /** It is being hit right now. */
  struck: boolean;
  /** The selected prop would blast it. */
  blast: boolean;
  edge: 'step' | 'you' | 'target' | null;
};

const EDGES = { step: colors.accent, you: colors.text, target: colors.accent };

function FloorTile({ floor, tile, look: { danger, struck, blast, edge } }: { floor: Floor; tile: Tile; look: Look }) {
  const points = cornersOf(floor, tile, 0.04)
    .map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ');
  const color = danger ? TINTS.hot : colors.heading;
  return (
    <>
      <Polygon points={points} fill={colors.background} fillOpacity={0.82} />
      <Polygon
        points={points}
        fill={color}
        fillOpacity={struck ? 0.75 : danger ? 0.3 : 0.06}
        stroke={edge ? EDGES[edge] : danger ? TINTS.hot : colors.line}
        strokeWidth={edge ? 2 : 1}
        strokeDasharray={edge === 'step' ? '5 3' : undefined}
      />
      {blast && <Polygon points={points} fill={TINTS.power} fillOpacity={0.4} />}
    </>
  );
}

type StandingProps = {
  floor: Floor;
  tile: Tile;
  size: { width: number; height: number };
  /** Lets taps through to what is behind it. */
  untouchable?: boolean;
  children: ReactNode;
};

/** Keeps a picture upright on its tile, and slides it along when the tile changes. */
function Standing({ floor, tile, size, untouchable, children }: StandingProps) {
  const reducedMotion = useReducedMotion();
  const tileWidth = floor.width / COLUMNS;
  const width = tileWidth * size.width;
  const height = tileWidth * size.height;
  const { x, y, scale } = feetAt(floor, tile);
  // Scaling keeps the middle in place, so the feet are half a scaled height below it.
  const left = x - width / 2;
  const top = y - (height * scale) / 2 - height / 2;
  const at = useRef({
    left: new Animated.Value(left),
    top: new Animated.Value(top),
    scale: new Animated.Value(scale),
  }).current;

  useEffect(() => {
    const glide = (value: Animated.Value, toValue: number) =>
      Animated.timing(value, {
        toValue,
        duration: reducedMotion ? 0 : GLIDE_MS,
        easing: Easing.out(Easing.quad),
        useNativeDriver: Platform.OS !== 'web',
      });
    const animation = Animated.parallel([glide(at.left, left), glide(at.top, top), glide(at.scale, scale)]);
    animation.start();
    return () => animation.stop();
  }, [at, left, top, scale, reducedMotion]);

  return (
    <Animated.View
      style={[
        styles.standing,
        {
          width,
          height,
          // Whoever is nearer covers whoever is behind.
          zIndex: tile.row + 1,
          pointerEvents: untouchable ? 'none' : 'box-none',
          transform: [{ translateX: at.left }, { translateY: at.top }, { scale: at.scale }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

type TileButtonProps = {
  floor: Floor;
  tile: Tile;
  label: string;
  selected?: boolean;
  onPress: () => void;
  children?: ReactNode;
};

function TileButton({ floor, tile, label, selected, onPress, children }: TileButtonProps) {
  const [backLeft, backRight, frontRight, frontLeft] = cornersOf(floor, tile, 0);
  const left = Math.min(backLeft.x, frontLeft.x);
  const right = Math.max(backRight.x, frontRight.x);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.tileButton,
        { left, top: backLeft.y, width: right - left, height: frontLeft.y - backLeft.y },
      ]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flexGrow: 1, minHeight: MIN_HEIGHT },
  fill: { flex: 1 },
  // Dims the floor and whoever is behind, so the drawings don't run together.
  body: { flex: 1, borderRadius: 12, backgroundColor: 'rgba(5, 10, 6, 0.55)' },
  beaten: { opacity: 0.25 },
  standing: { position: 'absolute', left: 0, top: 0 },
  tileButton: { position: 'absolute', zIndex: 10, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 5 },
  stepText: { color: colors.accent, fontFamily: fonts.bold, fontSize: 12, lineHeight: 15 },
});
