import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { expectedReward } from '../game/items/rewards.ts';
import { isUnlocked, pausesFor, type Save } from '../game/save/save.ts';
import type { Action } from '../game/save/update.ts';
import { BREAK_STYLES, LONGEST_BREAK } from '../game/study/breaks.ts';
import { dayOf } from '../game/study/dates.ts';
import { formatMinutes, MAX_MINUTES, MIN_MINUTES, MINUTE_STEP } from '../game/study/duration.ts';
import { CIRCUITS, circuitById, openableRooms } from '../game/world/circuits.ts';
import { classFor } from '../game/world/classes.ts';
import { dailyChange } from '../game/world/daily.ts';
import { useBlockerPermissions } from '../hooks/useBlockerPermissions';
import { MaterialGrid } from '../ui/items/MaterialGrid';
import { SettingsButton } from '../ui/settings/SettingsButton';
import { Body, Button, ChoiceRow, Field, Heading, Note, Stepper, Title } from '../ui/shared/components';
import { CircuitIcon } from '../ui/study/CircuitIcon';
import { CircuitScreen } from '../ui/study/CircuitScreen';
import { TimeSlider } from '../ui/study/TimeSlider';

type Props = {
  save: Save;
  dispatch: (action: Action) => void;
  onStart: (minutes: number, pulses: number) => void;
  onChooseApps: () => void;
};

export function StudyScreen({ save, dispatch, onStart, onChooseApps }: Props) {
  const circuit = circuitById(save.circuit);
  const { cleared, laps } = save.progress[save.circuit];
  const [viewed, setViewed] = useState<number | null>(null);
  const focused = viewed ?? save.room;
  const openable = openableRooms(circuit, cleared);
  const unlocked = CIRCUITS.filter(({ id }) => isUnlocked(save, id));

  const pressRoom = (room: number) => {
    if (openable.includes(room)) dispatch({ type: 'chooseRoom', room });
    setViewed(openable.includes(room) ? null : room);
  };

  return (
    <CircuitScreen
      circuit={circuit}
      cleared={cleared}
      current={save.room}
      focused={focused}
      onPressRoom={pressRoom}
      corner={
        <SettingsButton
          settings={save.settings}
          onChange={(changes) => dispatch({ type: 'changeSettings', changes })}
        />
      }
    >
      {viewed === null ? (
        <>
          <Title>Room {save.room + 1} is locked</Title>
          {unlocked.length > 1 && (
            <ChoiceRow
              label="Circuit"
              options={unlocked.map(({ id, name }) => ({ id, name, icon: <CircuitIcon id={id} /> }))}
              selected={save.circuit}
              onSelect={(id) => dispatch({ type: 'chooseCircuit', circuit: id })}
            />
          )}
          <Note>
            {circuit.name}
            {laps > 0 && `, lap ${laps + 1}`}. {circuit.intro} {describeRoom(save, openable)}
          </Note>
          <StudyControls save={save} dispatch={dispatch} onStart={onStart} onChooseApps={onChooseApps} />
        </>
      ) : (
        <>
          <Title>
            Room {viewed + 1} is {cleared.includes(viewed) ? 'cleared' : 'locked'}
          </Title>
          <Body>
            {cleared.includes(viewed)
              ? 'You already beat what was guarding this room.'
              : 'Clear a room that leads here first.'}
          </Body>
          <Button label={`Back to room ${save.room + 1}`} onPress={() => setViewed(null)} />
        </>
      )}
    </CircuitScreen>
  );
}

function describeRoom(save: Save, openable: number[]) {
  const { guard, treasure } = circuitById(save.circuit).rooms[save.room];
  if (guard === 'boss') return 'The boss turns up here once you beat the rest.';
  if (guard === 'mini') return `A mini-boss turns up here once you beat the rest.${treasure ? ' Extra loot.' : ''}`;
  if (treasure) return 'A dead end with extra loot.';
  return openable.length > 1 ? 'Tap another lit room to go there instead.' : '';
}

function StudyControls({ save, dispatch, onStart, onChooseApps }: Props) {
  const [chosen, setChosen] = useState(25);
  const [mode, setMode] = useState<'deep' | 'pulse'>('deep');
  const [pulses, setPulses] = useState(4);
  const [newSubject, setNewSubject] = useState('');
  /** Asked before a subject is deleted. */
  const [deleting, setDeleting] = useState<string | null>(null);
  const permissions = useBlockerPermissions();

  const { pulse } = save;
  const minutes = pulse ? pulse.minutes : chosen;
  const today = dailyChange(dayOf(Date.now()));
  const sessions = mode === 'pulse' ? pulses : 1;
  const expected = expectedReward({ circuit: circuitById(save.circuit), room: save.room, minutes }, today);
  const task = save.tasks.find(({ id }) => id === save.taskId);
  const breakStyle = BREAK_STYLES.find(({ id }) => id === save.breakStyle)!;

  const addSubject = () => {
    dispatch({ type: 'addSubject', name: newSubject });
    setNewSubject('');
  };

  return (
    <>
      {pulse ? (
        <>
          <Body>
            Pulse {pulse.done + 1} of {pulse.total}, {formatMinutes(pulse.minutes)} each.
          </Body>
          <Button
            label={`Start pulse ${pulse.done + 1}`}
            onPress={() => onStart(pulse.minutes, pulse.total)}
          />
          <Button
            kind="secondary"
            label="End the Pulse run"
            onPress={() => dispatch({ type: 'endPulseRun' })}
          />
        </>
      ) : (
        <>
          <TimeSlider
            label="Study time"
            minutes={minutes}
            min={MIN_MINUTES}
            max={MAX_MINUTES}
            step={MINUTE_STEP}
            note={`${expected.parts} parts`}
            onChange={setChosen}
          />
          <MaterialGrid
            entries={expected.materials.map(({ material, amount }) => ({
              material,
              text: describeAmount(amount),
            }))}
          />
          <Button label={startLabel(minutes, sessions)} onPress={() => onStart(minutes, sessions)} />
          <Note>
            {classFor(minutes).name}: opens {classFor(minutes).room}.
            {sessions > 1 && ` Each of the ${sessions} rooms pays this much.`} One long session pays
            much more than the same time in short ones. You can pause {pausesText(minutes)}.
          </Note>
        </>
      )}
      <Note>
        Today: {today.name}. {today.text}
      </Note>

      {!pulse && (
        <>
          <Heading>Run mode</Heading>
          <ChoiceRow
            label="Run mode"
            options={[
              { id: 'deep', name: 'Deep run' },
              { id: 'pulse', name: 'Pulse run' },
            ]}
            selected={mode}
            onSelect={setMode}
          />
          {mode === 'deep' ? (
            <Note>One session and one room. Good for an essay or a problem set.</Note>
          ) : (
            <>
              <Note>Shorter sessions in a row, with a room to fight in after each one.</Note>
              <Stepper
                label="Sessions"
                value={String(pulses)}
                canGoDown={pulses > 2}
                canGoUp={pulses < 12}
                onStep={(by) => setPulses(pulses + by)}
              />
            </>
          )}
        </>
      )}

      <Heading>Subject</Heading>
      {task && <Note>Working on: {task.title}</Note>}
      <ChoiceRow
        label="Subject"
        options={[{ id: '', name: 'None' }, ...save.subjects.map((name) => ({ id: name, name }))]}
        selected={save.subject ?? ''}
        onSelect={(subject) => dispatch({ type: 'chooseSubject', subject: subject || null })}
      />
      {save.subject && save.subject !== deleting && (
        <Button small kind="secondary" label={`Delete ${save.subject}`} onPress={() => setDeleting(save.subject)} />
      )}
      {save.subject && save.subject === deleting && (
        <>
          <Body>Delete {save.subject}? Tasks lose this subject, but your study log keeps it.</Body>
          <View style={styles.choices}>
            <Button small kind="secondary" label="Keep it" onPress={() => setDeleting(null)} />
            <Button small label="Delete" onPress={() => dispatch({ type: 'deleteSubject', subject: deleting })} />
          </View>
        </>
      )}
      <Field
        label="Add a subject"
        value={newSubject}
        onChangeText={setNewSubject}
        onSubmitEditing={addSubject}
        returnKeyType="done"
        maxLength={30}
      />
      {newSubject.trim() !== '' && (
        <Button small label={`Add ${newSubject.trim()}`} onPress={addSubject} />
      )}

      <Heading>Break</Heading>
      <ChoiceRow
        label="Break style"
        options={BREAK_STYLES}
        selected={save.breakStyle}
        onSelect={(style) => dispatch({ type: 'setBreak', style, fixed: save.fixedBreak })}
      />
      <Note>{breakStyle.text}</Note>
      {save.breakStyle === 'fixed' && (
        <TimeSlider
          small
          label="Break"
          minutes={save.fixedBreak}
          min={1}
          max={LONGEST_BREAK}
          step={1}
          onChange={(fixed) => dispatch({ type: 'setBreak', style: 'fixed', fixed })}
        />
      )}

      <Heading>App blocking</Heading>
      <Note>{blockingSummary(save.blockedApps.length, permissions)}</Note>
      <Button label="Choose apps to block" kind="secondary" onPress={onChooseApps} />
    </>
  );
}

/** "40% chance", or "2 to 3" once finding one is certain. */
function describeAmount(amount: number) {
  if (amount < 1) return `${Math.max(1, Math.floor(amount * 100))}% chance`;
  return `${Math.floor(amount)} to ${Math.floor(amount) + 1}`;
}

function pausesText(minutes: number) {
  const pauses = pausesFor(minutes);
  return pauses === 1 ? 'once' : `${pauses} times`;
}

function startLabel(minutes: number, pulses: number) {
  const each = formatMinutes(minutes);
  return pulses > 1 ? `Study ${pulses} × ${each}` : `Study for ${each}`;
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
  choices: { flexDirection: 'row', gap: 8 },
});
