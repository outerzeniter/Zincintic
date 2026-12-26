import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { placeOnCircuit, ROOMS } from '../game/circuit.ts';
import type { Save } from '../game/save.ts';
import { CircuitScreen } from '../ui/CircuitScreen';
import { Body, Button, Title } from '../ui/components';
import { Frame } from '../ui/Frame';
import { colors, fonts } from '../ui/theme';
import { useBlockerPermissions } from '../useBlockerPermissions';

// The 1-minute session is only here so the loop can be tested quickly.
const LENGTHS = [1, 15, 25, 50];

type Props = {
  save: Save;
  onStart: (minutes: number) => void;
  onChooseApps: () => void;
};

export function StudyScreen({ save, onStart, onChooseApps }: Props) {
  const { index: current, lap } = placeOnCircuit(save.room);
  const [focused, setFocused] = useState(current);

  return (
    <CircuitScreen current={current} focused={focused} onPressRoom={setFocused}>
      {focused === current ? (
        <StudyControls
          save={save}
          title={`Room ${current + 1} is locked`}
          lap={lap}
          onStart={onStart}
          onChooseApps={onChooseApps}
        />
      ) : (
        <>
          <Title>
            Room {focused + 1} is {focused < current ? 'cleared' : 'locked'}
          </Title>
          <Body>{describeOtherRoom(focused, current)}</Body>
          <Button label={`Back to room ${current + 1}`} onPress={() => setFocused(current)} />
        </>
      )}
    </CircuitScreen>
  );
}

function describeOtherRoom(room: number, current: number) {
  if (room < current) return 'You already beat what was guarding this room.';
  const boss = ROOMS[room].boss ? 'The boss of this Circuit waits here. ' : '';
  return `${boss}Rooms open in order, so clear room ${room} first.`;
}

type ControlsProps = Props & { title: string; lap: number };

function StudyControls({ save, title, lap, onStart, onChooseApps }: ControlsProps) {
  const [minutes, setMinutes] = useState(25);
  const permissions = useBlockerPermissions();

  return (
    <>
      <Title>{title}</Title>
      <Body>Pick one task, start the timer and put your phone down.</Body>
      <View style={styles.lengths} accessibilityRole="radiogroup">
        {LENGTHS.map((length) => {
          const selected = length === minutes;
          return (
            <Pressable
              key={length}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() => setMinutes(length)}
              style={styles.length}
            >
              <Frame
                color={selected ? colors.accent : colors.line}
                fill={selected ? colors.accentFill : colors.background}
                style={styles.lengthFrame}
              >
                <Text style={[styles.lengthText, selected && styles.selectedText]}>
                  {length} min
                </Text>
              </Frame>
            </Pressable>
          );
        })}
      </View>
      <Button label={`Study for ${minutes} min`} onPress={() => onStart(minutes)} />
      <Button label="Choose apps to block" kind="secondary" onPress={onChooseApps} />
      <Body>{blockingSummary(save.blockedApps.length, permissions)}</Body>
      <Body>
        Studied so far: {save.studiedMinutes} min. Parts: {save.parts}.{lap > 1 && ` Lap ${lap}.`}
      </Body>
    </>
  );
}

function blockingSummary(count: number, permissions: { overlay: boolean; usage: boolean } | null) {
  if (!permissions) return 'App blocking only works in the Android app for now.';
  if (count === 0) return 'No apps are blocked while you study.';
  const apps = count === 1 ? '1 app' : `${count} apps`;
  if (!permissions.overlay || !permissions.usage) {
    return `${apps} chosen, but blocking is off until you finish the setup.`;
  }
  return `${apps} blocked while you study.`;
}

const styles = StyleSheet.create({
  lengths: { flexDirection: 'row', gap: 6 },
  length: { flex: 1 },
  lengthFrame: { minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  lengthText: { color: colors.text, fontFamily: fonts.body, fontSize: 15 },
  selectedText: { color: colors.accent, fontFamily: fonts.bold },
});
