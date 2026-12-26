import { useState } from 'react';
import { StyleSheet, Text, TextInput } from 'react-native';

import { placeOnCircuit, ROOMS } from '../game/circuit.ts';
import { formatMinutes, MAX_MINUTES, parseMinutes } from '../game/duration.ts';
import type { Save } from '../game/save.ts';
import { CircuitScreen } from '../ui/CircuitScreen';
import { Body, Button, Title } from '../ui/components';
import { Frame } from '../ui/Frame';
import { colors, fonts } from '../ui/theme';
import { useBlockerPermissions } from '../useBlockerPermissions';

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
  const [typed, setTyped] = useState('25');
  const minutes = parseMinutes(typed);
  const permissions = useBlockerPermissions();

  return (
    <>
      <Title>{title}</Title>
      <Body>Pick one task and type how long you want to study.</Body>
      <Frame color={colors.accent} style={styles.time}>
        <TextInput
          accessibilityLabel="Study time in minutes"
          value={typed}
          onChangeText={setTyped}
          keyboardType="number-pad"
          returnKeyType="done"
          selectTextOnFocus
          maxLength={3}
          selectionColor={colors.accent}
          style={styles.input}
        />
        <Text style={styles.unit}>minutes</Text>
      </Frame>
      <Button
        label={minutes ? `Study for ${formatMinutes(minutes)}` : 'Type your study time'}
        disabled={!minutes}
        onPress={() => minutes && onStart(minutes)}
      />
      {!minutes && typed !== '' && <Body>Use a whole number from 1 to {MAX_MINUTES}.</Body>}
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
  time: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  input: {
    position: 'relative',
    width: 96,
    minHeight: 56,
    padding: 0,
    color: colors.accent,
    fontFamily: fonts.heading,
    fontSize: 40,
    textAlign: 'center',
  },
  unit: { color: colors.text, fontFamily: fonts.body, fontSize: 18 },
});
