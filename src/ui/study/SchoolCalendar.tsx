import { useState } from 'react';

import type { Save } from '../../game/save/save.ts';
import type { Action } from '../../game/save/update.ts';
import { type Day, dayName, dayOf } from '../../game/study/dates.ts';
import type { CalendarSync } from '../../hooks/useCalendar';
import { Body, Button, Field, Heading, Name, Note, Panel } from '../shared/components';

type Props = { save: Save; dispatch: (action: Action) => void; calendar: CalendarSync; today: Day };

/** Connects the player's Brightspace calendar, so its due dates become tasks. */
export function SchoolCalendar({ save, dispatch, calendar, today }: Props) {
  const [link, setLink] = useState('');
  const { state, problem, sync } = calendar;
  const busy = state === 'busy';

  return (
    <>
      <Heading>Brightspace</Heading>
      {problem && <Body>{problem}</Body>}
      {save.calendar ? (
        <Connected
          save={save}
          calendar={save.calendar}
          busy={busy}
          today={today}
          onSync={sync}
          dispatch={dispatch}
        />
      ) : (
        <Panel>
          <Body>Your due dates can turn into tasks on their own. In a browser, open Brightspace and:</Body>
          <Body>1. Open Calendar, then Settings, and turn on Enable Calendar Feeds.</Body>
          <Body>2. Back in Calendar, press Subscribe and pick All Calendars and Tasks.</Body>
          <Body>3. Copy the link it shows and paste it here.</Body>
          <Field
            label="Calendar link"
            value={link}
            onChangeText={setLink}
            autoCapitalize="none"
            autoCorrect={false}
            inputMode="url"
          />
          <Button
            label={busy ? 'Reading your calendar' : 'Connect'}
            disabled={busy || !link.trim()}
            onPress={() => sync(link)}
          />
          <Note>The link is private, so it is only kept on this phone.</Note>
        </Panel>
      )}
    </>
  );
}

type ConnectedProps = {
  save: Save;
  calendar: NonNullable<Save['calendar']>;
  busy: boolean;
  today: Day;
  onSync: (link: string) => void;
  dispatch: (action: Action) => void;
};

function Connected({ save, calendar, busy, today, onSync, dispatch }: ConnectedProps) {
  const fromSchool = save.tasks.filter(({ event }) => event).length;
  return (
    <>
      <Panel>
        <Name>Connected</Name>
        <Note>
          {fromSchool} {fromSchool === 1 ? 'task' : 'tasks'} from school. Last read{' '}
          {dayName(dayOf(calendar.syncedAt), today)}, and about once an hour while you play.
        </Note>
        <Button
          small
          label={busy ? 'Reading your calendar' : 'Read it now'}
          disabled={busy}
          onPress={() => onSync(calendar.url)}
        />
        <Button
          small
          kind="secondary"
          label="Disconnect"
          onPress={() => dispatch({ type: 'forgetCalendar' })}
        />
      </Panel>
      {calendar.others.length > 0 && <Note>Also on your calendar. Add the ones you want to study for.</Note>}
      {calendar.others.map(({ id, title, course, due }) => (
        <Panel key={id}>
          <Name>{title}</Name>
          <Note>
            {dayName(due, today)}
            {course && `, ${course}`}
          </Note>
          <Button
            small
            kind="secondary"
            label="Add"
            accessibilityLabel={`Add ${title}`}
            onPress={() => dispatch({ type: 'addEvent', id, now: Date.now() })}
          />
        </Panel>
      ))}
    </>
  );
}
