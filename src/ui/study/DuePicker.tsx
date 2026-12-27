import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Press } from '../shared/Press';

import {
  type Day, dayName, END_OF_DAY, monthName, readTime, startOfMonth, type Time, timeName, weeksOf,
} from '../../game/study/dates.ts';
import { Body, Button, ChoiceRow, Field, Note } from '../shared/components';
import { Frame } from '../shared/Frame';
import { colors, fonts } from '../shared/theme';

type DayProps = {
  today: Day;
  selected: Day;
  onSelect: (day: Day) => void;
  /** Days that already have something due. */
  busy: Day[];
};

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** How many months the list shows. The arrow goes further. */
const MONTHS_AHEAD = 12;

/** A month to pick a day from. Days before today can't be picked. */
export function DayPicker({ today, selected, onSelect, busy }: DayProps) {
  const [month, setMonth] = useState(startOfMonth(selected));
  const [choosing, setChoosing] = useState(false);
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
        <Press
          sound="toggle"
          accessibilityRole="button"
          accessibilityLabel={`${monthName(month)}, choose a month`}
          accessibilityState={{ expanded: choosing }}
          onPress={() => setChoosing(!choosing)}
          style={styles.monthName}
        >
          <Frame
            color={choosing ? colors.accent : colors.line}
            fill={choosing ? colors.accentFill : colors.background}
            glitching={choosing}
            style={styles.monthBox}
          >
            <Text style={styles.monthText}>{monthName(month)}</Text>
            <Text style={styles.monthText}>{choosing ? '−' : '+'}</Text>
          </Frame>
        </Press>
        <Button
          small
          kind="secondary"
          label=">"
          accessibilityLabel="Month after"
          onPress={() => setMonth(startOfMonth(month, 1))}
        />
      </View>
      {choosing && (
        <ChoiceRow
          label="Month"
          options={Array.from({ length: MONTHS_AHEAD }, (_, index) => {
            const id = startOfMonth(today, index);
            return { id, name: monthName(id) };
          })}
          selected={month}
          onSelect={(id) => {
            setMonth(id);
            setChoosing(false);
          }}
        />
      )}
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
                outlined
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

/** What was typed for a time. It may not be a real time yet. */
export type TypedTime = { hours: string; minutes: string; half: 'AM' | 'PM' };

export function typedTime(time: Time): TypedTime {
  const [clock, half] = timeName(time).split(' ');
  const [hours, minutes] = clock.split(':');
  return { hours, minutes, half: half as TypedTime['half'] };
}

export const timeFrom = ({ hours, minutes, half }: TypedTime) => readTime(hours, minutes, half);

type TimeProps = {
  value: TypedTime;
  onChange: (value: TypedTime) => void;
  /** The player's own times, shown after the end of the day. */
  presets: Time[];
  onPresets: (presets: Time[]) => void;
};

export function TimePicker({ value, onChange, presets, onPresets }: TimeProps) {
  const time = timeFrom(value);
  const [saving, setSaving] = useState(false);
  const isNew = time !== null && time !== END_OF_DAY && !presets.includes(time);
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
        label="Saved times"
        options={[...new Set([END_OF_DAY, ...presets])].map((id) => ({ id, name: timeName(id) }))}
        selected={time}
        onSelect={(id) => onChange(typedTime(id))}
      />
      {isNew && !saving && (
        <Button small kind="secondary" label={`Save ${timeName(time)} for next time`} onPress={() => setSaving(true)} />
      )}
      {isNew && saving && (
        <>
          <Note>Which saved time should {timeName(time)} replace?</Note>
          <View style={styles.presets}>
            {presets.map((preset) => (
              <Button
                key={preset}
                small
                kind="secondary"
                label={timeName(preset)}
                accessibilityLabel={`Replace ${timeName(preset)} with ${timeName(time)}`}
                onPress={() => {
                  onPresets(presets.map((other) => (other === preset ? time : other)));
                  setSaving(false);
                }}
              />
            ))}
            <Button small kind="secondary" label="Cancel" onPress={() => setSaving(false)} />
          </View>
        </>
      )}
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
  monthRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  monthName: { flex: 1 },
  monthBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    paddingHorizontal: 16,
  },
  monthText: { color: colors.heading, fontFamily: fonts.heading, fontSize: 17 },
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
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  clock: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  part: { width: 72 },
  colon: { color: colors.text, fontFamily: fonts.heading, fontSize: 22 },
});
