import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import { Press } from '../shared/Press';
import Svg, { Path } from 'react-native-svg';

import {
  type Circuit,
  MAP_HEIGHT,
  MAP_WIDTH,
  ROOM_SIZE,
  type Room,
  visibleRooms,
  wirePath,
} from '../../game/world/circuits.ts';
import { FadeToBlack } from '../shared/FadeToBlack';
import { Frame } from '../shared/Frame';
import { colors, fonts } from '../shared/theme';
import { useReducedMotion } from '../shared/useReducedMotion';

/** Close enough to feature one room, with its neighbours in view on both sides. */
const ZOOM = 1.45;

const CHIP = 'M150 112h108l10 10v76l-10 10H142l-10-10v-68z';
const CHIP_PINS =
  'M150 112v-9M150 208v9M175 112v-9M175 208v9M200 112v-9M200 208v9M225 112v-9M225 208v9' +
  'M250 112v-9M250 208v9M132 135h-9M268 135h9M132 160h-9M268 160h9M132 185h-9M268 185h9';
const BOOK =
  'M200 146v34M200 146c-8-7-20-8-30-6v34c10-2 22-1 30 6 8-7 20-8 30-6v-34c-10-2-22-1-30 6z';

const LOCK = 'M-9-2H9v13H-9zM-5-2v-5a5 5 0 0110 0v5';
const CROWN = 'M-13 9l-2-18 8 7 7-11 7 11 8-7-2 18z';
const HELMET = 'M-11-3a11 11 0 0122 0v13h-7V3H-4v7h-7zM0-14v11';
const GUARD_ICONS = { boss: CROWN, mini: HELMET };
const GEM = 'M-8-10H8l6 8L0 13-14-2zM-14-2h28M0 13L-5-2l3-8M0 13L5-2l-3-8';
const CHECK = 'M-11 0l8 8 14-16';

type Props = {
  circuit: Circuit;
  /** Rooms already cleared this lap. */
  cleared: number[];
  /** The room being studied for. */
  current: number;
  /** The room to centre on. */
  focused: number;
  /** Makes the current room pulse while its door charges. */
  charging?: boolean;
  onPressRoom?: (room: number) => void;
};

/** The circuit of rooms, centred on one of them and fading to black at the bottom. */
export function CircuitMap({ circuit, cleared, current, focused, charging = false, onPressRoom }: Props) {
  const [view, setView] = useState({ width: 0, height: 0 });
  const camera = useCamera(circuit.rooms[focused]);
  const visible = visibleRooms(circuit, cleared);

  return (
    <View
      style={styles.view}
      onLayout={({ nativeEvent: { layout } }) =>
        setView({ width: layout.width, height: layout.height })
      }
    >
      {view.width > 0 && (
        <Animated.View
          style={[
            styles.map,
            {
              left: view.width / 2,
              top: view.height * 0.46,
              transform: [
                { translateX: Animated.multiply(camera.x, -ZOOM) },
                { translateY: Animated.multiply(camera.y, -ZOOM) },
              ],
            },
          ]}
        >
          <Svg
            width={MAP_WIDTH * ZOOM}
            height={MAP_HEIGHT * ZOOM}
            viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
          >
            {circuit.wires
              .filter(({ from, to }) => visible.includes(from) && visible.includes(to))
              .map((wire) => {
                const live = !wire.decoration && cleared.includes(wire.from);
                return (
                  <Path
                    key={`${wire.from}-${wire.to}`}
                    d={wirePath(circuit, wire)}
                    fill="none"
                    stroke={live ? colors.accent : colors.line}
                    strokeWidth={2.5}
                    strokeDasharray={live ? undefined : '2.5 4'}
                  />
                );
              })}
            {circuit.chip && (
              <>
                <Path d={CHIP} fill={colors.panel} stroke={colors.line} strokeWidth={2} />
                <Path d={CHIP_PINS} stroke={colors.line} strokeWidth={2} />
                <Path
                  d={BOOK}
                  fill="none"
                  stroke={colors.accent}
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                />
              </>
            )}
          </Svg>
          {visible.map((index) => (
            <RoomBox
              key={index}
              number={index + 1}
              room={circuit.rooms[index]}
              state={
                cleared.includes(index) ? 'cleared' : index === current ? 'current' : 'locked'
              }
              focused={index === focused}
              charging={charging && index === current}
              onPress={onPressRoom && (() => onPressRoom(index))}
            />
          ))}
        </Animated.View>
      )}
      <FadeToBlack from={0.55} />
    </View>
  );
}

/** The map point in the middle of the view. It glides to a room when the focus changes. */
function useCamera({ x, y }: Room) {
  const camera = useRef(new Animated.ValueXY({ x, y })).current;
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    Animated.timing(camera, {
      toValue: { x, y },
      duration: reducedMotion ? 0 : 500,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [camera, x, y, reducedMotion]);

  return camera;
}

type RoomBoxProps = {
  number: number;
  room: Room;
  state: 'cleared' | 'current' | 'locked';
  focused: boolean;
  charging: boolean;
  onPress?: () => void;
};

function RoomBox({ number, room, state, focused, charging, onPress }: RoomBoxProps) {
  const { x, y, guard, treasure } = room;
  const pulse = usePulse(charging);
  const color = state === 'locked' ? colors.line : colors.accent;
  const size = ROOM_SIZE * ZOOM;

  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={`Room ${number}, ${state}${guard ? `, ${guard === 'boss' ? 'boss' : 'mini-boss'}` : ''}${treasure ? ', extra loot' : ''}`}
      accessibilityState={{ selected: focused }}
      disabled={!onPress}
      onPress={onPress}
      style={[styles.room, { left: x * ZOOM - size / 2, top: y * ZOOM - size / 2 }]}
    >
      <Animated.View style={[styles.fill, { opacity: pulse }]}>
        <Frame
          color={color}
          fill={state === 'locked' ? colors.panel : colors.accentFill}
          dashed={state === 'current'}
          glitching={focused}
          style={styles.roomFrame}
        >
          {state === 'current' ? (
            <Text style={styles.number}>{number}</Text>
          ) : (
            <View>
              <Svg width={52} height={52} viewBox="-18 -18 36 36">
                <Path
                  d={state === 'cleared' ? CHECK : guard ? GUARD_ICONS[guard] : treasure ? GEM : LOCK}
                  fill="none"
                  stroke={color}
                  strokeWidth={2}
                  strokeLinejoin="round"
                />
              </Svg>
            </View>
          )}
        </Frame>
      </Animated.View>
    </Press>
  );
}

/** Fades between bright and dim while active, and stays bright otherwise. */
function usePulse(active: boolean) {
  const opacity = useRef(new Animated.Value(1)).current;
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!active || reducedMotion) return;
    const fadeTo = (toValue: number) =>
      Animated.timing(opacity, {
        toValue,
        duration: 1100,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: Platform.OS !== 'web',
        isInteraction: false,
      });
    const loop = Animated.loop(Animated.sequence([fadeTo(0.55), fadeTo(1)]));
    loop.start();
    return () => {
      loop.stop();
      opacity.setValue(1);
    };
  }, [active, opacity, reducedMotion]);

  return opacity;
}

const styles = StyleSheet.create({
  view: { flex: 1, overflow: 'hidden' },
  map: { position: 'absolute', width: MAP_WIDTH * ZOOM, height: MAP_HEIGHT * ZOOM },
  room: { position: 'absolute', width: ROOM_SIZE * ZOOM, height: ROOM_SIZE * ZOOM },
  fill: { flex: 1 },
  roomFrame: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  number: { color: colors.accent, fontFamily: fonts.heading, fontSize: 36 },
});
