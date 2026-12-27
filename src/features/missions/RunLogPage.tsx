import { StyleSheet, View } from 'react-native';

import type { Save } from '../../game/save/save.ts';
import { type Day, dayName, dayOf, weekdayName } from '../../game/study/dates.ts';
import { formatMinutes } from '../../game/study/duration.ts';
import { subjectMinutes, totalMinutes, weekMinutes } from '../../game/study/studyLog.ts';
import { circuitById } from '../../game/world/circuits.ts';
import { Body, Heading, Meter, Name, Note, Panel } from '../../ui/components';

const RECENT_RUNS = 20;

export function RunLogPage({ save, today }: { save: Save; today: Day }) {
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
  day: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dayName: { width: 36 },
  dayMinutes: { width: 64, alignItems: 'flex-end' },
  grow: { flex: 1 },
  subject: { gap: 4 },
});
