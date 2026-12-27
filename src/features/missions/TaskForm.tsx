import { useState } from 'react';

import type { Save } from '../../game/save/save.ts';
import type { Action } from '../../game/save/update.ts';
import { addDays, type Day, END_OF_DAY } from '../../game/study/dates.ts';
import { Button, ChoiceRow, Field, Panel } from '../../ui/components';
import { DayPicker, DueText, timeFrom, TimePicker, typedTime } from './DuePicker';
import { TaskTime } from './TaskTime';

type Props = { save: Save; dispatch: (action: Action) => void; today: Day; onClose: () => void };

export function TaskForm({ save, dispatch, today, onClose }: Props) {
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
