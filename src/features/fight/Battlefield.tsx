import { type ComponentProps, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg from 'react-native-svg';

import { TINTS } from '../../art/art.ts';
import { ENEMY_ART } from '../../art/enemies/index.ts';
import { PLAYER_ART } from '../../art/player.ts';
import { PROP_ART } from '../../art/props.ts';
import { TRAP_ART } from '../../art/traps.ts';
import { canSee, distance, isSame, keyOf, type Tile, tilesOf } from '../../game/fight/board.ts';
import { describeEffects } from '../../game/fight/effects.ts';
import type { Move } from '../../game/fight/enemies.ts';
import { isEnraged, nextMove } from '../../game/fight/enemyMoves.ts';
import { type Fight, isSeen, possibleSteps, stepCost } from '../../game/fight/fight.ts';
import { enemyOrder, isWaiting } from '../../game/fight/order.ts';
import { isInDanger, isNearBlast } from '../../game/fight/positions.ts';
import { type PlacedProp, propById, PROPS } from '../../game/fight/props.ts';
import type { Trap } from '../../game/fight/traps.ts';
import { isWithinReach } from '../../game/fight/zones.ts';
import type { Settings } from '../../game/save/settings.ts';
import type { SoundName } from '../../sound/sounds';
import { AsciiArt } from '../../ui/AsciiArt';
import { Press } from '../../ui/Press';
import { colors, fonts } from '../../ui/theme';
import { useArtFrame } from '../../ui/useArtFrame';
import { Effect, Fighter } from './BattleEffect';
import { FloorTile, FOG_SHADES, type Look } from './FloorTile';
import { cornerFor, cornersOf, type Floor, isOnScreen, viewOf } from './perspective';
import { Standing } from './Standing';
import { useGlide } from './useGlide';

/** Room above the floor for the heads of whoever stands at the back. */
const HEADROOM = 62;
const MIN_HEIGHT = 224;
/** How large a picture is at the front edge, compared to the width of a tile there. */
const ENEMY_SIZE = { width: 1.6, height: 1.5 };
const GUARD_SIZES = { boss: { width: 2.5, height: 2.05 }, mini: { width: 2, height: 1.75 } };
const PLAYER_SIZE = { width: 1.1, height: 1.25 };
const PROP_SIZE = { width: 0.95, height: 0.8 };
const TRAP_SIZE = { width: 0.85, height: 0.5 };
/** The smallest button that is easy to tap. */
const LEAST_TAP = 44;
/** An artillery blast covers three tiles. */
const BLAST_SIZE = { width: 3.4, height: 1.9 };

/** What fills everyone's shape, and the line around it. */
const BODIES = {
  you: { fill: '#1f3b46', edge: '#e8fbff' },
  enemy: { fill: '#0d3a19', edge: '#2fe044' },
  target: { fill: '#3a430d', edge: '#c5e02d' },
  prop: { fill: '#12241a', edge: '#4d7a58' },
  /** A boss at half its health. */
  enraged: { fill: '#47130f', edge: TINTS.hot },
};

function bodyOf(fight: Fight, index: number) {
  if (isEnraged(fight.opponents[index])) return BODIES.enraged;
  return index === fight.target ? BODIES.target : BODIES.enemy;
}

/** Props that do something have a line in their own color. */
const PROP_BODIES = Object.fromEntries(
  PROPS.map(({ id }) => {
    const { glow } = PROP_ART[id];
    return [id, glow ? { ...BODIES.prop, edge: TINTS[glow] } : BODIES.prop];
  }),
);

/** Traps are yours, so they are filled like you are. */
const TRAP_BODIES = Object.fromEntries(
  Object.entries(TRAP_ART).map(([id, { glow }]) => [id, { fill: BODIES.you.fill, edge: TINTS[glow] }]),
);

type Props = {
  fight: Fight;
  playing: ComponentProps<typeof Fighter>['playing'];
  /** The enemy move that plays right now. */
  move: Move | null;
  settings: Settings;
  selected: PlacedProp | Trap | null;
  /** Where the trap you are holding can go. Empty when you aren't putting one down. */
  placing: Tile[];
  disabled: boolean;
  onStep: (tile: Tile) => void;
  onTarget: (index: number) => void;
  onSelect: (prop: PlacedProp | Trap) => void;
  onPlace: (tile: Tile) => void;
};

/** The room's floor in perspective, with flat pictures standing on it. */
export function Battlefield({
  fight, playing, move, settings, selected, placing, disabled, onStep, onTarget, onSelect, onPlace,
}: Props) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const corner = cornerFor(fight.size, fight.tile);
  const floor: Floor = {
    width: size.width,
    top: HEADROOM,
    height: size.height - HEADROOM,
    corner,
    view: viewOf(fight.size),
  };
  // Pictures glide to their new place by themselves, and the floor under them goes along.
  const movingFloor = { ...floor, corner: useGlide(corner) };
  const drift = useArtFrame(FOG_SHADES.length, fight.sight !== null);
  const steps = (disabled || placing.length > 0 ? [] : possibleSteps(fight)).map((path) => ({ path, end: path[path.length - 1] }));
  const cost = stepCost(fight);
  const order = enemyOrder(fight);
  const threatening = order.filter((index) => !isWaiting(fight, index)).map((index) => fight.opponents[index]);
  const isShown = (tile: Tile) => canSee(fight, tile) && isOnScreen(floor, tile);
  const props = fight.props.filter(({ tile }) => isShown(tile));
  const traps = fight.traps.filter(({ tile }) => isShown(tile));
  // The selected one comes first, so its area is always clear.
  const glowing = props
    .filter((prop) => propById(prop.id).near || propById(prop.id).pulse)
    // Tapping a prop always shows its area.
    .filter((prop) => settings.showPropAreas || prop === selected)
    .sort((a, b) => Number(b === selected) - Number(a === selected));
  const target = fight.opponents[fight.target];

  const actor = playing?.scene.actor;
  const attacker = typeof actor === 'number' ? fight.opponents[actor] : undefined;

  const trapGlowAt = (tile: Tile) => {
    const trap = traps
      .filter((other) => settings.showPropAreas || other === selected)
      .find((other) => distance(other.tile, tile) <= other.reach);
    return trap ? TRAP_ART[trap.item].glow : null;
  };

  const lookOf = (tile: Tile): Look => {
    const threats = !settings.showTileHints ? [] : threatening.filter((opponent) => isInDanger(fight, opponent, nextMove(fight, opponent), tile));
    return {
      fog: canSee(fight, tile) ? null : FOG_SHADES[(tile.column * 2 + tile.row * 3 + drift) % FOG_SHADES.length],
      danger: threats.length > 0,
      struck: !!move && !!attacker && isInDanger(fight, attacker, move, tile),
      blast: !!selected && 'id' in selected && propById(selected.id).blast !== undefined && isNearBlast(selected, tile),
      glow: glowOf(glowing.find((prop) => isWithinReach(prop, tile))) ?? trapGlowAt(tile),
      crossed: settings.showTileHints && steps.some(({ path }) => path.some((other) => isSame(other, tile))),
      edge: placing.some((free) => isSame(free, tile))
        ? 'place'
        : settings.showTileHints && steps.some(({ end }) => isSame(end, tile))
        ? 'step'
        : isSame(tile, fight.tile)
          ? 'you'
          : isSeen(fight, target) && isSame(tile, target.tile)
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
            {tilesOf(fight.size)
              .filter((tile) => isOnScreen(movingFloor, tile))
              .map((tile) => (
                <FloorTile key={keyOf(tile)} floor={movingFloor} tile={tile} look={lookOf(tile)} />
              ))}
          </Svg>

          {props.map((prop) => {
            const { art, worn } = PROP_ART[prop.id];
            return (
              <Standing key={`${prop.id} ${keyOf(prop.tile)}`} floor={floor} tile={prop.tile} size={PROP_SIZE}>
                <Press accessible={false} style={styles.fill} onPress={() => onSelect(prop)}>
                  <AsciiArt
                    art={worn && prop.hitsLeft < propById(prop.id).hits! ? worn : art}
                    color={prop === selected ? colors.accent : colors.muted}
                    body={PROP_BODIES[prop.id]}
                    style={styles.fill}
                  />
                </Press>
              </Standing>
            );
          })}

          {traps.map((trap) => (
            <Standing key={`trap ${keyOf(trap.tile)}`} floor={floor} tile={trap.tile} size={TRAP_SIZE} untouchable>
              <AsciiArt
                art={TRAP_ART[trap.item].art}
                color={trap === selected ? colors.accent : colors.text}
                body={TRAP_BODIES[trap.item]}
                style={styles.fill}
              />
            </Standing>
          ))}

          {fight.opponents.map(({ enemy, health, tile }, index) => {
            // Once a boss is here, the ones beaten before it are gone.
            if (!isShown(tile) || (health === 0 && fight.arrivedOn !== null && fight.result === 'fighting')) return null;
            return (
              <Standing key={index} floor={floor} tile={tile} size={enemy.rank ? GUARD_SIZES[enemy.rank] : ENEMY_SIZE}>
                <Press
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
                      body={bodyOf(fight, index)}
                      style={styles.fill}
                    />
                  </Fighter>
                  {health > 0 && order.length > 1 && (
                    <Text style={styles.place}>{order.indexOf(index) + 1}</Text>
                  )}
                </Press>
              </Standing>
            );
          })}

          <Standing floor={floor} tile={fight.tile} size={PLAYER_SIZE} untouchable>
            <Fighter body="you" playing={playing} style={styles.fill}>
              <AsciiArt art={PLAYER_ART} color={colors.text} body={BODIES.you} style={styles.fill} />
            </Fighter>
          </Standing>

          {playing?.scene.ground && (
            <Standing key={`blast ${playing.id}`} floor={floor} tile={fight.aimedAt} size={BLAST_SIZE} untouchable>
              <Effect hit={{ effect: playing.scene.ground, change: 0 }} />
            </Standing>
          )}

          {/* On top of the pictures, so a tile can be tapped even when someone stands in front of it. */}
          {props.map((prop) => {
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
          {traps.map((trap) => (
            <TileButton
              key={`trap ${keyOf(trap.tile)}`}
              floor={floor}
              tile={trap.tile}
              label={`Your trap, ${placeOf(trap.tile)}. ${describeTrap(trap)}`}
              selected={trap === selected}
              onPress={() => onSelect(trap)}
            />
          ))}
          {placing.filter((tile) => isOnScreen(floor, tile)).map((tile) => (
            <TileButton
              key={`place ${keyOf(tile)}`}
              floor={floor}
              tile={tile}
              label={`Put the trap on ${placeOf(tile)}`}
              sound={null}
              onPress={() => onPlace(tile)}
            />
          ))}
          {/* A slide can end far off the screen, so every tile it crosses can be tapped. The first is always in view. */}
          {steps
            .flatMap(({ path, end }) => path.map((tile, away) => ({ tile, away, end })))
            .filter(({ tile }) => isOnScreen(floor, tile))
            // The nearest ones are drawn last, so nothing else covers them.
            .sort((a, b) => b.away - a.away)
            .map(({ tile, away, end }) => (
              <TileButton
                key={keyOf(tile)}
                floor={floor}
                tile={tile}
                label={`Step to ${placeOf(end)}, ${cost ? `for ${cost} charge` : 'free'}`}
                repeated={away > 0}
                sound="step"
                onPress={() => onStep(end)}
              />
            ))}
        </>
      )}
    </View>
  );
}

/** Such as "Snare: 10 damage, weaken 5 to every enemy within 1 tile." */
export const describeTrap = ({ name, effects, reach }: Trap) =>
  `${name}: ${describeEffects(effects.map((effect) => ({ ...effect, all: false }))).toLowerCase()} to every enemy within ` +
  `${reach} ${reach === 1 ? 'tile' : 'tiles'}, once one comes near.`;

const glowOf = (prop?: PlacedProp) => (prop && PROP_ART[prop.id].glow) ?? null;

const placeOf = ({ column, row }: Tile) => `row ${row + 1}, column ${column + 1}`;

type TileButtonProps = {
  floor: Floor;
  tile: Tile;
  label: string;
  selected?: boolean;
  /** Does the same as another button, so a screen reader skips it. */
  repeated?: boolean;
  sound?: SoundName | null;
  onPress: () => void;
};

/** An invisible button over a tile. */
function TileButton({ floor, tile, label, selected, repeated, sound, onPress }: TileButtonProps) {
  const [backLeft, backRight, frontRight, frontLeft] = cornersOf(floor, tile, 0);
  // A slide can end outside the view, so the button stays at the edge where it can be tapped.
  const left = Math.max(0, Math.min(backLeft.x, frontLeft.x, floor.width - LEAST_TAP));
  const right = Math.min(floor.width, Math.max(backRight.x, frontRight.x, LEAST_TAP));
  const bottom = Math.min(floor.top + floor.height, frontLeft.y);
  const top = Math.min(backLeft.y, bottom - LEAST_TAP / 2);
  return (
    <Press
      sound={sound}
      aria-hidden={repeated}
      importantForAccessibility={repeated ? 'no' : 'auto'}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.tileButton,
        { left, top, width: right - left, height: bottom - top },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  root: { flexGrow: 1, minHeight: MIN_HEIGHT, overflow: 'hidden' },
  fill: { flex: 1 },
  beaten: { opacity: 0.25 },
  place: {
    position: 'absolute',
    top: -4,
    alignSelf: 'center',
    paddingHorizontal: 5,
    color: colors.background,
    backgroundColor: colors.muted,
    fontFamily: fonts.bold,
    fontSize: 13,
    lineHeight: 16,
  },
  tileButton: { position: 'absolute', zIndex: 10 },
});
