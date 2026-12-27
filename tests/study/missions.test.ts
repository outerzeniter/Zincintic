import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { sessionWorth } from '../../src/game/items/rewards.ts';
import { NEW_SAVE } from '../../src/game/save/save.ts';
import type { Action } from '../../src/game/save/update.ts';
import { bountiesFor, DAILY, TIERS, WEEKLY } from '../../src/game/study/bounties.ts';
import {
  addDays, dayName, dayOf, daysBetween, monthName, readTime, startOfMonth, timeName, weekOf, weeksOf,
} from '../../src/game/study/dates.ts';
import { suggestOrder, type Task, whyNow } from '../../src/game/study/navigator.ts';
import { dueForReview, type LogEntry, subjectMinutes, weekMinutes } from '../../src/game/study/studyLog.ts';
import { DAILY_CHANGES, dailyChange } from '../../src/game/world/daily.ts';
import { MINUTE, NOW, run, study, TODAY } from '../helpers/save.ts';

describe('mission board', () => {
  const entry = (daysAgo: number, minutes: number, subject: string | null = null): LogEntry => ({
    endedAt: NOW - daysAgo * 24 * 60 * MINUTE,
    minutes,
    subject,
    task: null,
    circuit: 'starter',
    room: 0,
  });
  const task = (id: string, due: string, minutes: number, studied = 0): Task => ({
    id, title: id, subject: null, due, minutes, studied, done: false,
  });

  test('the navigator puts overdue work first, then what needs most time a day', () => {
    const tasks = [
      task('essay', '2027-01-05', 100),
      task('quiz', '2026-12-28', 60),
      task('late', '2026-12-24', 10),
    ];
    assert.deepEqual(suggestOrder(tasks, NOW).map(({ id }) => id), ['late', 'quiz', 'essay']);
    assert.equal(whyNow(tasks[1], NOW), '60 min left, about 30 a day');
    assert.equal(whyNow(tasks[2], NOW), 'Overdue by 2 days');
  });

  test('the time of day decides what is late and what is due first', () => {
    const at = (id: string, dueTime: string) => ({ ...task(id, TODAY, 60), dueTime });
    const order = suggestOrder([at('evening', '18:00'), at('noon', '12:00'), at('early', '08:00')], NOW);
    assert.deepEqual(order.map(({ id }) => id), ['early', 'noon', 'evening']);
    assert.equal(whyNow(order[0], NOW), 'Overdue since earlier today');
    assert.equal(whyNow(order[1], NOW), '60 min left, due in 2 h');
  });

  test('times are typed and shown on a 12-hour clock', () => {
    assert.deepEqual([readTime('5', '30', 'PM'), readTime('12', '00', 'AM'), readTime('12', '5', 'PM')], ['17:30', '00:00', '12:05']);
    for (const [hours, minutes] of [['0', '10'], ['13', '00'], ['5', '60'], ['', '00'], ['5', ''], ['x', '1']]) {
      assert.equal(readTime(hours, minutes, 'AM'), null, `${hours}:${minutes}`);
    }
    assert.deepEqual(['00:05', '12:00', '23:59'].map(timeName), ['12:05 AM', '12:00 PM', '11:59 PM']);
  });

  test('the calendar has every day of a month once, under the right weekday', () => {
    const weeks = weeksOf('2027-02-01');
    assert.equal(weeks.length, 4);
    assert.equal(weeksOf(startOfMonth(TODAY)).flat().filter(Boolean).length, 31);
    assert.equal(weeksOf(startOfMonth(TODAY))[0][1], '2026-12-01', 'a Tuesday');
    assert.equal(startOfMonth(TODAY, 2), '2027-02-01');
    assert.equal(monthName('2027-02-01'), 'February 2027');
  });

  test('a new task is slotted in without undoing a manual order', () => {
    const add = (id: string, due: string): Action => ({
      type: 'addTask', now: NOW, task: { id, title: id, subject: null, due, minutes: 60 },
    });
    const three = run(NEW_SAVE, add('b', '2026-12-30'), add('c', '2027-01-20'), add('a', '2026-12-27'));
    assert.deepEqual(three.tasks.map(({ id }) => id), ['a', 'b', 'c']);
    const moved = run(three, { type: 'moveTask', id: 'c', by: -1 });
    assert.deepEqual(moved.tasks.map(({ id }) => id), ['a', 'c', 'b']);
    assert.equal(run(moved, { type: 'moveTask', id: 'a', by: -1 }), moved);
  });

  test('studying for a task counts toward it and tags the log', () => {
    const save = run(
      NEW_SAVE,
      { type: 'addSubject', name: 'Biology' },
      { type: 'addTask', now: NOW, task: { id: 'q', title: 'Quiz', subject: 'Biology', due: TODAY, minutes: 60 } },
      { type: 'chooseTask', id: 'q' },
      ...study(25),
    );
    assert.equal(save.tasks[0].studied, 25);
    assert.equal(save.log[0].subject, 'Biology');
    assert.equal(save.log[0].task, 'Quiz');
  });

  test('the same subject is not added twice', () => {
    const save = run(NEW_SAVE, { type: 'addSubject', name: 'Math' }, { type: 'addSubject', name: ' math ' });
    assert.deepEqual(save.subjects, ['Math']);
    assert.equal(run(save, { type: 'addSubject', name: '  ' }), save);
  });

  test('each bounty tier pays once, and the next one pays more', () => {
    const log = Array.from({ length: 7 }, (_, i) => ({ ...entry(i, 60, `s${i}`), beaten: ['x'] }));
    const done = bountiesFor(log, TODAY, []).find((b) => b.progress === b.goal)!;
    const claim: Action = { type: 'claimBounty', id: done.id, now: NOW };
    const paid = run({ ...NEW_SAVE, log }, claim);
    assert.equal(paid.parts, done.reward);
    assert.equal(run(paid, claim), paid);
    const next = bountiesFor(log, TODAY, paid.claimed).find((b) => b.id.startsWith(done.id.slice(0, -1)))!;
    assert.equal(next.tier, 2);
    assert.ok(next.reward > done.reward && next.goal > done.goal);
    const unfinished = bountiesFor([], TODAY, [])[0];
    assert.equal(run(NEW_SAVE, { type: 'claimBounty', id: unfinished.id, now: NOW }), NEW_SAVE);
  });

  test('bounties pay at least 10 parts, and at least what their sessions earn', () => {
    const seen = new Map<string, number[]>();
    for (let i = 0; i < 7 * WEEKLY.length; i++) {
      const day = addDays(TODAY, i);
      const [first] = [bountiesFor([], day, [])];
      for (const { id } of first) {
        const [period, , key] = id.split(' ');
        const claimed: string[] = [];
        seen.set(`${period} ${key}`, Array.from({ length: TIERS }, (_, tier) => {
          const { reward } = bountiesFor([], day, claimed).find((b) => b.id.startsWith(id.slice(0, -1)))!;
          claimed.push(id.slice(0, -1) + (tier + 1));
          return reward;
        }));
      }
    }
    assert.equal(seen.size, DAILY.length + WEEKLY.length);
    for (const [key, rewards] of seen) {
      assert.ok(rewards[0] >= 10, key);
      assert.ok(rewards.every((reward, i) => i === 0 || reward > rewards[i - 1]), key);
    }
    assert.ok(seen.get('weekly days')![0] >= Math.floor(3 * sessionWorth(45)));
  });

  test('a five minute session finishes no bounty', () => {
    const quick = { ...entry(0, 5, 'Math'), beaten: ['x'] };
    for (let i = 0; i < 60; i++) {
      const day = addDays(TODAY, i);
      const log = [{ ...quick, endedAt: NOW + i * 24 * 60 * MINUTE }];
      assert.ok(bountiesFor(log, day, []).every(({ progress, goal }) => progress < goal), day);
    }
  });

  test('at least 25 daily and 25 weekly bounties take turns, and none returns before all have been there', () => {
    for (const [kinds, period, days] of [[DAILY, 'daily', 1], [WEEKLY, 'weekly', 7]] as const) {
      assert.ok(kinds.length >= 25);
      const keys = Array.from({ length: kinds.length / 2 }, (_, turn) =>
        bountiesFor([], addDays(TODAY, turn * days), []).filter((b) => b.period === period).map(({ id }) => id.split(' ')[2]),
      ).flat();
      assert.deepEqual([...keys].sort(), kinds.map(({ key }) => key).sort());
      assert.equal(new Set(kinds.map(({ text }) => text('x'))).size, kinds.length);
    }
  });

  test('bounties count the right sessions', () => {
    const at = (hours: number, minutes: number, rest: Partial<LogEntry> = {}): LogEntry => ({
      ...entry(0, minutes), endedAt: new Date(2026, 11, 26, hours).getTime(), ...rest,
    });
    const log = [
      at(9, 30, { subject: 'Math', task: 'Quiz', beaten: ['a', 'b'] }),
      at(13, 60, { subject: 'Art', beaten: ['a'] }),
      at(17, 20, { beaten: ['a', 'b', 'c'] }),
      at(20, 90, { subject: 'Math' }),
    ];
    const count = (kinds: typeof DAILY, key: string) => kinds.find((kind) => kind.key === key)!.count(log);
    const daily = {
      'sessions-50': 2, 'before-noon': 30, early: 30, afternoon: 80, evening: 90, 'after-school': 110, enemies: 3, 'one-subject': 120,
      'two-subjects': 2, tasks: 1, 'two-longest': 150, 'three-longest': 180, 'parts-of-day': 3, 'tagged-sessions': 3, 'focus-time': 150, 'rooms-50': 1,
    };
    for (const [key, expected] of Object.entries(daily)) assert.equal(count(DAILY, key), expected, key);
    // It was a Saturday.
    const weekly = { weekend: 200, weekdays: 0, 'best-day': 200, 'morning-days': 1, 'evening-days': 1, 'double-days': 1, 'days-90': 1 };
    for (const [key, expected] of Object.entries(weekly)) assert.equal(count(WEEKLY, key), expected, key);
  });

  test('a deleted subject leaves tasks, but stays in the log', () => {
    const save = run(
      NEW_SAVE,
      { type: 'addSubject', name: 'Math' },
      { type: 'addSubject', name: 'Art' },
      { type: 'addTask', now: NOW, task: { id: 'q', title: 'Quiz', subject: 'Art', due: TODAY, minutes: 60 } },
      ...study(25),
      { type: 'deleteSubject', subject: 'Art' },
    );
    assert.deepEqual([save.subjects, save.subject, save.tasks[0].subject, save.log[0].subject], [['Math'], null, null, 'Art']);
  });

  test('there are always two different daily and two different weekly bounties', () => {
    for (let i = 0; i < 60; i++) {
      const bounties = bountiesFor([], addDays(TODAY, i), []);
      assert.equal(new Set(bounties.map(({ id }) => id)).size, 4);
      assert.equal(bounties.filter(({ period }) => period === 'weekly').length, 2);
      const claimed = bounties.flatMap(({ id }) => [1, 2, 3, 4].map((tier) => id.slice(0, -1) + tier));
      assert.ok(bountiesFor([], addDays(TODAY, i), claimed).every(({ id, tier }) => tier === TIERS && claimed.includes(id)));
    }
  });

  test('the log adds up days and subjects, and finds what to review', () => {
    const log = [entry(0, 25, 'Math'), entry(0, 10, 'Art'), entry(1, 50, 'Math'), entry(5, 30, 'Latin')];
    const week = weekMinutes(log, TODAY);
    assert.equal(week[0].day, '2026-12-21');
    assert.deepEqual(week.map(({ minutes }) => minutes), [30, 0, 0, 0, 50, 35, 0]);
    assert.deepEqual(subjectMinutes(log, ['Math', 'Art', 'Latin']).map((s) => s.subject), ['Art', 'Latin', 'Math']);
    assert.deepEqual(dueForReview(log, TODAY), [{ subject: 'Latin', days: 5 }]);
  });

  test('days are counted in local time, across years and clock changes', () => {
    assert.equal(dayOf(NOW), TODAY);
    assert.equal(addDays(TODAY, 7), '2027-01-02');
    assert.equal(daysBetween('2027-03-01', '2027-04-01'), 31);
    assert.equal(weekOf('2026-12-27'), '2026-12-21');
    assert.equal(dayName('2026-12-27', TODAY), 'tomorrow');
    assert.equal(dayName('2027-01-02', TODAY), 'Sat, Jan 2');
  });

  test('the daily change is the same all day and varies between days', () => {
    assert.equal(dailyChange(TODAY), dailyChange(TODAY));
    const names = Array.from({ length: 30 }, (_, i) => dailyChange(addDays(TODAY, i)).name);
    assert.equal(new Set(names).size, DAILY_CHANGES.length);
  });
});
