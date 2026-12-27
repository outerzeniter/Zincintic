import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Press } from '../shared/Press';

import {
  type Day, dayName, END_OF_DAY, monthName, readTime, startOfMonth, type Time, timeName, weeksOf,
} from '../../game/study/dates.ts';
import { Body, Button, ChoiceRow, Field, Note } from '../shared/components';
import { colors, fonts } from '../shared/theme';

type DayProps = {
  today: Day;
  selected: Day;
  onSelect: (day: Day) => void;
  /** Days that already have something due. */
  busy: Day[];
};

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** A month to pick a day from. Days before today can't be picked. */
export function DayPicker({ today, selected, onSelect, busy }: DayProps) {
  const [month, setMonth] = useState(startOfMonth(selected));
  return (
    <View style={styles.month}>
      <View style={styles.monthRow}>
        <Button
          small
          kind="secondary"
          label="<"
          accessibilityLabel="Month before"
          disabled={month <= startOfMonth(today)}
          onPress={() => setMonth(startOfMonth(month, -1))}
        />
        <Text style={styles.monthName}>{monthName(month)}</Text>
        <Button
          small
          kind="secondary"
          label=">"
          accessibilityLabel="Month after"
          onPress={() => setMonth(startOfMonth(month, 1))}
        />
      </View>
      <View style={styles.week}>
        {WEEK.map((name) => (
          <Text key={name} style={styles.weekday}>
            {name}
          </Text>
        ))}
      </View>
      {weeksOf(month).map((week, row) => (
        <View key={row} style={styles.week}>
          {week.map((day, column) => {
            if (!day) return <View key={column} style={styles.day} />;
            const chosen = day === selected;
            const past = day < today;
            const hasWork = busy.includes(day);
            return (
              <Press
                key={column}
                accessibilityRole="button"
                accessibilityLabel={`${dayName(day, today)}${hasWork ? ', has work due' : ''}`}
                accessibilityState={{ selected: chosen, disabled: past }}
                disabled={past}
                onPress={() => onSelect(day)}
                style={[styles.day, styles.realDay, day === today && styles.today, chosen && styles.chosen]}
              >
                <Text style={[styles.number, past && styles.past, chosen && styles.chosenNumber]}>
                  {Number(day.slice(8))}
                </Text>
                {hasWork && <View style={styles.dot} />}
              </Press>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const COMMON: Time[] = ['08:00', '12:00', '17:00', END_OF_DAY];

/** What was typed for a time. It may not be a real time yet. */
export type TypedTime = { hours: string; minutes: string; half: 'AM' | 'PM' };

export function typedTime(time: Time): TypedTime {
  const [clock, half] = timeName(time).split(' ');
  const [hours, minutes] = clock.split(':');
  return { hours, minutes, half: half as TypedTime['half'] };
}

export const timeFrom = ({ hours, minutes, half }: TypedTime) => readTime(hours, minutes, half);

export function TimePicker({ value, onChange }: { value: TypedTime; onChange: (value: TypedTime) => void }) {
  const time = timeFrom(value);
  return (
    <View style={styles.time}>
      <View style={styles.clock}>
        <View style={styles.part}>
          <Field
            label="Hour"
            value={value.hours}
            onChangeText={(hours) => onChange({ ...value, hours })}
            keyboardType="number-pad"
            selectTextOnFocus
            maxLength={2}
          />
        </View>
        <Text style={styles.colon}>:</Text>
        <View style={styles.part}>
          <Field
            label="Minute"
            value={value.minutes}
            onChangeText={(minutes) => onChange({ ...value, minutes })}
            keyboardType="number-pad"
            selectTextOnFocus
            maxLength={2}
          />
        </View>
        <ChoiceRow
          label="Morning or afternoon"
          options={[
            { id: 'AM', name: 'AM' },
            { id: 'PM', name: 'PM' },
          ]}
          selected={value.half}
          onSelect={(half) => onChange({ ...value, half })}
        />
      </View>
      <ChoiceRow
        label="Common times"
        options={COMMON.map((id) => ({ id, name: timeName(id) }))}
        selected={time}
        onSelect={(id) => onChange(typedTime(id))}
      />
      {!time && <Note>Use an hour from 1 to 12 and minutes from 0 to 59.</Note>}
    </View>
  );
}

/** The day and time together, such as "Due Fri, Jan 8 at 5:00 PM". */
export function DueText({ due, dueTime, today }: { due: Day; dueTime?: Time | null; today: Day }) {
  return (
    <Body>
      Due {dayName(due, today)}
      {dueTime && ` at ${timeName(dueTime)}`}
    </Body>
  );
}

const styles = StyleSheet.create({
  month: { gap: 4 },
  monthRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  monthName: { flex: 1, color: colors.heading, fontFamily: fonts.heading, fontSize: 18, textAlign: 'center' },
  week: { flexDirection: 'row', gap: 4 },
  weekday: { flex: 1, color: colors.muted, fontFamily: fonts.body, fontSize: 12, textAlign: 'center' },
  day: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' },
  realDay: { borderWidth: 1, borderColor: '#0d3a18', backgroundColor: colors.background },
  today: { borderColor: colors.heading },
  chosen: { borderColor: colors.accent, backgroundColor: colors.accentFill },
  number: { color: colors.text, fontFamily: fonts.body, fontSize: 16 },
  past: { color: colors.line },
  chosenNumber: { color: colors.accent, fontFamily: fonts.bold },
  dot: { position: 'absolute', bottom: 5, width: 5, height: 5, backgroundColor: colors.danger },
  time: { gap: 8 },
  clock: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  part: { width: 72 },
  colon: { color: colors.text, fontFamily: fonts.heading, fontSize: 22 },
});
