import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { MOST_TASK_MINUTES, type Save, TIME_STEP } from '../game/save/save.ts';
import type { Action } from '../game/save/update.ts';
import { bountiesFor, TIERS } from '../game/study/bounties.ts';
import { addDays, type Day, dayName, dayOf, END_OF_DAY, timeName, weekdayName } from '../game/study/dates.ts';
import { formatMinutes } from '../game/study/duration.ts';
import { whyNow } from '../game/study/navigator.ts';
import { dueForReview, subjectMinutes, totalMinutes, weekMinutes } from '../game/study/studyLog.ts';
import { circuitById } from '../game/world/circuits.ts';
import type { CalendarSync } from '../hooks/useCalendar';
import { Body, Button, ChoiceRow, Field, Heading, Meter, Name, Note, Panel, Title } from '../ui/shared/components';
import { DayPicker, DueText, timeFrom, TimePicker, typedTime } from '../ui/study/DuePicker';
import { SchoolCalendar } from '../ui/study/SchoolCalendar';
import { TimeSlider } from '../ui/study/TimeSlider';

const PAGES = [
  { id: 'route', name: 'Navigator' },
  { id: 'bounties', name: 'Bounties' },
  { id: 'log', name: 'Run log' },
] as const;

type Page = (typeof PAGES)[number]['id'];
type Props = {
  save: Save;
  dispatch: (action: Action) => void;
  calendar: CalendarSync;
  onStudy: () => void;
};

export function MissionsScreen({ save, dispatch, calendar, onStudy }: Props) {
  const [page, setPage] = useState<Page>('route');
  const today = dayOf(Date.now());

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Title>Mission Board</Title>
      <ChoiceRow label="Mission Board page" options={[...PAGES]} selected={page} onSelect={setPage} />
      {page === 'route' && (
        <Route save={save} dispatch={dispatch} calendar={calendar} onStudy={onStudy} today={today} />
      )}
      {page === 'bounties' && <Bounties save={save} dispatch={dispatch} today={today} />}
      {page === 'log' && <RunLog save={save} today={today} />}
    </ScrollView>
  );
}

function Route({ save, dispatch, calendar, onStudy, today }: Props & { today: Day }) {
  const [adding, setAdding] = useState(false);
  const review = dueForReview(save.log, today);

  const study = (action: Action) => {
    dispatch(action);
    onStudy();
  };

  return (
    <>
      <Body>Tell the navigator what is due. Each task is a room on your route.</Body>
      {save.tasks.map((task, index) => (
        <Panel key={task.id} highlight={index === 0}>
          <Name>
            {index + 1}. {task.title}
          </Name>
          <Note>
            Due {dayName(task.due, today)}
            {task.dueTime && ` at ${timeName(task.dueTime)}`}
            {task.subject && `, ${task.subject}`}
          </Note>
          <Meter value={Math.min(task.studied, task.minutes)} max={task.minutes} />
          <Note>{whyNow(task, Date.now())}</Note>
          <TaskTime
            minutes={task.minutes}
            onChange={(minutes) => dispatch({ type: 'setTaskMinutes', id: task.id, minutes })}
          />
          <View style={styles.actions}>
            <Button
              small
              label="Study"
              accessibilityLabel={`Study ${task.title}`}
              onPress={() => study({ type: 'chooseTask', id: task.id })}
            />
            <Button
              small
              kind="secondary"
              label="Done"
              accessibilityLabel={`Finish ${task.title}`}
              onPress={() => dispatch({ type: 'finishTask', id: task.id })}
            />
            <Button
              small
              kind="secondary"
              label="Up"
              accessibilityLabel={`Move ${task.title} up`}
              disabled={index === 0}
              onPress={() => dispatch({ type: 'moveTask', id: task.id, by: -1 })}
            />
            <Button
              small
              kind="secondary"
              label="Down"
              accessibilityLabel={`Move ${task.title} down`}
              disabled={index === save.tasks.length - 1}
              onPress={() => dispatch({ type: 'moveTask', id: task.id, by: 1 })}
            />
          </View>
        </Panel>
      ))}
      {save.tasks.length > 1 && (
        <Button
          kind="secondary"
          label="Suggest the best order"
          onPress={() => dispatch({ type: 'suggestOrder', now: Date.now() })}
        />
      )}
      {adding ? (
        <TaskForm save={save} dispatch={dispatch} today={today} onClose={() => setAdding(false)} />
      ) : (
        <Button label="Add a task" onPress={() => setAdding(true)} />
      )}

      <SchoolCalendar save={save} dispatch={dispatch} calendar={calendar} today={today} />

      {review.length > 0 && (
        <>
          <Heading>Time to come back to</Heading>
          <Note>Close the book, write down what you remember, then look up only the gaps.</Note>
          {review.map(({ subject, days }) => (
            <Panel key={subject}>
              <Name>{subject}</Name>
              <Note>Last studied {days} days ago</Note>
              <Button
                small
                kind="secondary"
                label="Review"
                accessibilityLabel={`Review ${subject}`}
                onPress={() => study({ type: 'chooseSubject', subject })}
              />
            </Panel>
          ))}
        </>
      )}
    </>
  );
}

function TaskTime({ minutes, onChange }: { minutes: number; onChange: (minutes: number) => void }) {
  return (
    <TimeSlider
      small
      label="Needs about"
      minutes={minutes}
      min={TIME_STEP}
      max={MOST_TASK_MINUTES}
      step={TIME_STEP}
      onChange={onChange}
    />
  );
}

type TaskFormProps = Pick<Props, 'save' | 'dispatch'> & { today: Day; onClose: () => void };

function TaskForm({ save, dispatch, today, onClose }: TaskFormProps) {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [due, setDue] = useState(addDays(today, 3));
  const [time, setTime] = useState(typedTime(END_OF_DAY));
  const [minutes, setMinutes] = useState(60);
  const dueTime = timeFrom(time);

  const add = () => {
    if (!dueTime) return;
    const now = Date.now();
    const task = { id: String(now), title: title.trim(), subject: subject || null, due, dueTime, minutes };
    dispatch({ type: 'addTask', now, task });
    onClose();
  };

  return (
    <Panel>
      <Field label="What is due?" value={title} onChangeText={setTitle} maxLength={60} />
      {save.subjects.length > 0 && (
        <ChoiceRow
          label="Task subject"
          options={[{ id: '', name: 'None' }, ...save.subjects.map((name) => ({ id: name, name }))]}
          selected={subject}
          onSelect={setSubject}
        />
      )}
      <DueText due={due} dueTime={dueTime} today={today} />
      <DayPicker today={today} selected={due} onSelect={setDue} busy={save.tasks.map((task) => task.due)} />
      <TimePicker
        value={time}
        onChange={setTime}
        presets={save.settings.dueTimes}
        onPresets={(dueTimes) => dispatch({ type: 'changeSettings', changes: { dueTimes } })}
      />
      <TaskTime minutes={minutes} onChange={setMinutes} />
      <Button label="Add to route" disabled={!title.trim() || !dueTime} onPress={add} />
      <Button kind="secondary" label="Cancel" onPress={onClose} />
    </Panel>
  );
}

function Bounties({ save, dispatch, today }: Pick<Props, 'save' | 'dispatch'> & { today: Day }) {
  const bounties = bountiesFor(save.log, today, save.claimed);
  return (
    <>
      <Body>
        You have {save.parts} parts. A bounty pays at least what its sessions earned all over
        again, and each of its {TIERS} tiers adds a bigger bonus.
      </Body>
      {(['daily', 'weekly'] as const).map((period) => (
        <View key={period} style={styles.group}>
          <Heading>{period === 'daily' ? 'Today' : 'This week'}</Heading>
          {bounties
            .filter((bounty) => bounty.period === period)
            .map(({ id, text, progress, goal, tier, reward }) => {
              const claimed = save.claimed.includes(id);
              const ready = progress === goal && !claimed;
              return (
                <Panel key={id} highlight={ready}>
                  <Name>{text}</Name>
                  <Meter value={progress} max={goal} />
                  <Note>
                    Tier {tier} of {TIERS}, {progress} of {goal}.{' '}
                    {claimed ? 'All collected.' : `Pays ${reward} parts.`}
                  </Note>
                  {ready && (
                    <Button
                      small
                      label={`Collect ${reward} parts`}
                      onPress={() => dispatch({ type: 'claimBounty', id, now: Date.now() })}
                    />
                  )}
                </Panel>
              );
            })}
        </View>
      ))}
    </>
  );
}

const RECENT_RUNS = 20;

function RunLog({ save, today }: { save: Save; today: Day }) {
  const { log, subjects } = save;
  const week = weekMinutes(log, today);
  const weekTotal = week.reduce((sum, { minutes }) => sum + minutes, 0);
  const busiest = Math.max(...week.map(({ minutes }) => minutes));
  const bySubject = subjectMinutes(log, subjects);
  const most = Math.max(0, ...bySubject.map(({ minutes }) => minutes));

  if (log.length === 0) return <Body>Your finished sessions will show up here.</Body>;
  return (
    <>
      <Heading>This week</Heading>
      <Body>
        {formatMinutes(weekTotal) || '0 min'} this week, {formatMinutes(totalMinutes(log))} in all.
      </Body>
      <Panel>
        {week.map(({ day, minutes }) => (
          <View key={day} style={styles.day}>
            <View style={styles.dayName}>
              <Note>{weekdayName(day)}</Note>
            </View>
            <View style={styles.grow}>
              <Meter value={minutes} max={busiest} />
            </View>
            <View style={styles.dayMinutes}>
              <Note>{minutes} min</Note>
            </View>
          </View>
        ))}
      </Panel>

      {bySubject.length > 0 && (
        <>
          <Heading>Subjects</Heading>
          {bySubject.length > 1 && <Note>{bySubject[0].subject} has had the least time.</Note>}
          <Panel>
            {bySubject.map(({ subject, minutes }) => (
              <View key={subject} style={styles.subject}>
                <Body>
                  {subject}: {formatMinutes(minutes) || '0 min'}
                </Body>
                <Meter value={minutes} max={most} />
              </View>
            ))}
          </Panel>
        </>
      )}

      <Heading>Recent runs</Heading>
      {log
        .slice(-RECENT_RUNS)
        .reverse()
        .map((entry) => (
          <Panel key={entry.endedAt}>
            <Name>
              {formatMinutes(entry.minutes)}, {dayName(dayOf(entry.endedAt), today)}
            </Name>
            {(entry.subject || entry.task) && (
              <Body>{[entry.subject, entry.task].filter(Boolean).join(', ')}</Body>
            )}
            <Note>
              {circuitById(entry.circuit).name}, room {entry.room + 1}.{' '}
              {entry.beaten ? `Beat ${entry.beaten.join(', ')}.` : 'Not cleared yet.'}
            </Note>
          </Panel>
        ))}
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 14 },
  group: { gap: 14 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  day: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dayName: { width: 36 },
  dayMinutes: { width: 64, alignItems: 'flex-end' },
  grow: { flex: 1 },
  subject: { gap: 4 },
});
