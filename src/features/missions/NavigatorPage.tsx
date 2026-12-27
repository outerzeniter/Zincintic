import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Save } from '../../game/save/save.ts';
import type { Action } from '../../game/save/update.ts';
import { type Day, dayName, timeName } from '../../game/study/dates.ts';
import { whyNow } from '../../game/study/navigator.ts';
import { dueForReview } from '../../game/study/studyLog.ts';
import { Body, Button, Heading, Meter, Name, Note, Panel } from '../../ui/components';
import { SchoolCalendar } from './SchoolCalendar';
import { TaskForm } from './TaskForm';
import { TaskTime } from './TaskTime';
import type { CalendarSync } from './useCalendar';

type Props = {
  save: Save;
  dispatch: (action: Action) => void;
  calendar: CalendarSync;
  onStudy: () => void;
  today: Day;
};

export function NavigatorPage({ save, dispatch, calendar, onStudy, today }: Props) {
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

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
