import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { NEW_SAVE, type Save } from '../../src/game/save/save.ts';
import { update } from '../../src/game/save/update.ts';
import { type CalendarEvent, calendarUrl, guessMinutes, readCalendar } from '../../src/game/study/calendar.ts';
import { dayOf } from '../../src/game/study/dates.ts';

const NOW = new Date(2026, 11, 26, 10).getTime();
const event = (...lines: string[]) => ['BEGIN:VEVENT', ...lines, 'END:VEVENT'].join('\r\n');
const calendar = (...events: string[]) =>
  ['BEGIN:VCALENDAR', 'VERSION:2.0', ...events, 'END:VCALENDAR'].join('\r\n');

describe('reading a calendar', () => {
  test('due work keeps its name, course and local day', () => {
    const lateEvening = new Date(2026, 11, 30, 23, 59);
    const utc = lateEvening.toISOString().replace(/[-:]|\.\d+/g, '');
    const [quiz] = readCalendar(
      calendar(event('UID:1@school', `DTSTART:${utc}`, `DTEND:${utc}`, 'SUMMARY:Quiz 3\\, chapters 4\\; 5 - Due', 'LOCATION:BIOL 101')),
    )!;
    assert.deepEqual(quiz, { id: '1@school', title: 'Quiz 3, chapters 4; 5', course: 'BIOL 101', due: '2026-12-30', dueTime: '23:59', isDue: true });
  });

  test('dates come in several shapes, and long lines are joined', () => {
    const events = readCalendar(
      calendar(
        event('UID:a', 'DTSTART;VALUE=DATE:20270105', 'SUMMARY:Essay about the fall of the Roman empi', ' re - Due'),
        event('UID:b', 'DTSTART;TZID="America/Indiana/Indianapolis":20270106T235900', 'SUMMARY:Lab - Due'),
      ),
    )!;
    assert.deepEqual(events.map(({ title, due, dueTime }) => [title, due, dueTime]), [
      ['Essay about the fall of the Roman empire', '2027-01-05', undefined],
      ['Lab', '2027-01-06', '23:59'],
    ]);
  });

  test('work that is listed twice is kept once, on its earliest day', () => {
    const events = readCalendar(
      calendar(
        event('UID:1', 'DTSTART:20270101T120000', 'SUMMARY:Homework 5 - Available'),
        event('UID:2', 'DTSTART:20270110T120000', 'SUMMARY:Homework 5 - Availability Ends'),
        event('UID:3', 'DTSTART:20270108T120000', 'SUMMARY:Homework 5 - Due'),
        event('UID:4', 'DTSTART:20270108T120000', 'SUMMARY:Guest lecture'),
      ),
    )!;
    assert.deepEqual(events.map(({ id, isDue }) => [id, isDue]), [['3', true], ['4', false]]);
  });

  test('anything else is turned away', () => {
    assert.equal(readCalendar('<!DOCTYPE html><title>Log in</title>'), null);
    assert.deepEqual(readCalendar(calendar()), []);
    assert.deepEqual(readCalendar(calendar(event('UID:1', 'SUMMARY:No date - Due'))), []);
    assert.equal(calendarUrl(' webcal://school.brightspace.com/feed.ics?token=abc '), 'https://school.brightspace.com/feed.ics?token=abc');
    for (const bad of ['', 'brightspace', 'http://school.edu/feed', 'https://nothing', 'javascript:alert(1)']) assert.equal(calendarUrl(bad), null, bad);
  });

  test('longer work gets more time', () => {
    assert.ok(guessMinutes('Final exam') > guessMinutes('Quiz 3'));
    assert.ok(guessMinutes('Quiz 3') > guessMinutes('Discussion 2'));
  });
});

describe('calendar tasks', () => {
  const work = (id: string, due: string, isDue = true): CalendarEvent => ({ id, title: `Work ${id}`, course: 'Biology', due, isDue });
  const read = (save: Save, ...events: CalendarEvent[]) =>
    update(save, { type: 'readCalendar', url: 'https://school.edu/feed', events, now: NOW });

  test('only work due in the next month is added, with its course as the subject', () => {
    const save = read(NEW_SAVE, work('past', '2026-12-20'), work('soon', '2026-12-28'), work('far', '2027-04-01'), work('class', '2026-12-27', false));
    assert.deepEqual(save.tasks.map(({ title, subject }) => [title, subject]), [['Work soon', 'Biology']]);
    assert.deepEqual(save.subjects, ['Biology']);
    assert.deepEqual(save.calendar?.others.map(({ id }) => id), ['class']);
    const added = update(save, { type: 'addEvent', id: 'class', now: NOW });
    assert.equal(added.tasks.length, 2);
    assert.deepEqual(added.calendar?.others, []);
  });

  test('reading again follows changed dates and keeps progress, without bringing back finished work', () => {
    const first = read(NEW_SAVE, work('1', '2026-12-28'), work('2', '2026-12-29'));
    const studied = { ...first, tasks: first.tasks.map((task) => ({ ...task, studied: 20 })) };
    const moved = read(studied, work('1', '2026-12-31'), work('2', '2026-12-29'));
    assert.equal(moved.tasks.length, 2);
    const one = moved.tasks.find(({ event }) => event === '1')!;
    assert.equal(one.due, '2026-12-31');
    assert.equal(one.studied, 20);
    const done = update(moved, { type: 'finishTask', id: one.id });
    assert.equal(read(done, work('1', '2026-12-31')).tasks.length, 1);
  });

  test("the time a task needs can be changed", () => {
    const save = read(NEW_SAVE, work('1', dayOf(NOW)));
    const { id } = save.tasks[0];
    assert.equal(update(save, { type: 'setTaskMinutes', id, minutes: 45 }).tasks[0].minutes, 45);
    assert.equal(update(save, { type: 'setTaskMinutes', id, minutes: 0 }).tasks[0].minutes, 15);
  });
});
