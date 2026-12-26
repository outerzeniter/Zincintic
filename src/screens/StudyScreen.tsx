import { useState } from 'react';

import { BREAK_STYLES } from '../game/breaks.ts';
import { CIRCUITS, circuitById, openableRooms } from '../game/circuits.ts';
import { classFor } from '../game/classes.ts';
import { dailyChange } from '../game/daily.ts';
import { dayOf } from '../game/dates.ts';
import { formatMinutes, MAX_MINUTES, parseMinutes } from '../game/duration.ts';
import { type Action, isUnlocked, type Save } from '../game/save.ts';
import { CircuitScreen } from '../ui/CircuitScreen';
import { Body, Button, ChoiceRow, Field, Heading, Note, Stepper, Title } from '../ui/components';
import { useBlockerPermissions } from '../useBlockerPermissions';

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
    >
      {viewed === null ? (
        <>
          <Title>Room {save.room + 1} is locked</Title>
          {unlocked.length > 1 && (
            <ChoiceRow
              label="Circuit"
              options={unlocked}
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
  const { boss, treasure } = circuitById(save.circuit).rooms[save.room];
  if (boss) return 'The boss waits here.';
  if (treasure) return 'A dead end with extra loot.';
  return openable.length > 1 ? 'Tap another lit room to go there instead.' : '';
}

function StudyControls({ save, dispatch, onStart, onChooseApps }: Props) {
  const [typed, setTyped] = useState('25');
  const [mode, setMode] = useState<'deep' | 'pulse'>('deep');
  const [pulses, setPulses] = useState(4);
  const [newSubject, setNewSubject] = useState('');
  const permissions = useBlockerPermissions();

  const { pulse } = save;
  const minutes = pulse ? pulse.minutes : parseMinutes(typed);
  const today = dailyChange(dayOf(Date.now()));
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
          <Field
            big
            label="Study time in minutes"
            unit="minutes"
            value={typed}
            onChangeText={setTyped}
            keyboardType="number-pad"
            returnKeyType="done"
            selectTextOnFocus
            maxLength={3}
          />
          <Note>
            {minutes
              ? `${classFor(minutes).name}: opens ${classFor(minutes).room}.`
              : `Use a whole number from 1 to ${MAX_MINUTES}.`}
          </Note>
          <Button
            label={startLabel(minutes, mode === 'pulse' ? pulses : 1)}
            disabled={!minutes}
            onPress={() => minutes && onStart(minutes, mode === 'pulse' ? pulses : 1)}
          />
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
        <Stepper
          label="Break"
          value={`${save.fixedBreak} min`}
          canGoDown={save.fixedBreak > 1}
          canGoUp={save.fixedBreak < 60}
          onStep={(by) =>
            dispatch({ type: 'setBreak', style: 'fixed', fixed: save.fixedBreak + by })
          }
        />
      )}

      <Heading>App blocking</Heading>
      <Note>{blockingSummary(save.blockedApps.length, permissions)}</Note>
      <Button label="Choose apps to block" kind="secondary" onPress={onChooseApps} />
    </>
  );
}

function startLabel(minutes: number | null, pulses: number) {
  if (!minutes) return 'Type your study time';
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
