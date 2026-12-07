import { describe, expect, it } from 'vitest'
import { ALL_DAYS, addDays, applies, completionRate, dayStats, removeTask, statusOf, streaks, toggleMark, validateBackup, type Data, type Task } from './logic'

const task = (id: string, from: string, extra: Partial<Task> = {}): Task => ({ id, title: id, days: ALL_DAYS, from, until: null, ...extra })

function withMarks(tasks: Task[], marks: [string, string, 'done' | 'miss'][]): Data {
  let data: Data = { tasks, months: {} }
  for (const [k, id, v] of marks) data = { ...data, months: { ...data.months, [k.slice(0, 7)]: toggleMark(data, k, id, v) } }
  return data
}

describe('dates', () => {
  it('crosses month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })
})

describe('applies', () => {
  it('respects start, end and weekdays', () => {
    const t = task('a', '2026-12-07', { days: [1], until: '2026-12-21' }) // Mondays only
    expect(applies(t, '2026-12-06')).toBe(false) // before start
    expect(applies(t, '2026-12-07')).toBe(true) // Monday
    expect(applies(t, '2026-12-08')).toBe(false) // Tuesday
    expect(applies(t, '2026-12-14')).toBe(true)
    expect(applies(t, '2026-12-21')).toBe(false) // deleted that day
  })
})

describe('status', () => {
  const t = task('a', '2026-12-01')
  it('unmarked past day is incomplete, unmarked today is open', () => {
    const data = withMarks([t], [])
    expect(statusOf(data, t, '2026-12-05', '2026-12-07')).toBe('auto')
    expect(statusOf(data, t, '2026-12-07', '2026-12-07')).toBe('open')
  })
  it('tick and cross set marks, same button clears', () => {
    let data = withMarks([t], [['2026-12-07', 'a', 'done']])
    expect(statusOf(data, t, '2026-12-07', '2026-12-07')).toBe('done')
    data = withMarks([t], [['2026-12-07', 'a', 'done'], ['2026-12-07', 'a', 'miss']])
    expect(statusOf(data, t, '2026-12-07', '2026-12-07')).toBe('miss')
    data = withMarks([t], [['2026-12-07', 'a', 'done'], ['2026-12-07', 'a', 'done']])
    expect(statusOf(data, t, '2026-12-07', '2026-12-07')).toBe('open')
  })
})

describe('stats', () => {
  const a = task('a', '2026-12-01')
  const b = task('b', '2026-12-01')
  const data = withMarks([a, b], [
    ['2026-12-01', 'a', 'done'], ['2026-12-01', 'b', 'done'],
    ['2026-12-02', 'a', 'done'], // b not marked: incomplete
    ['2026-12-03', 'a', 'done'], ['2026-12-03', 'b', 'done'],
    ['2026-12-04', 'a', 'done'], ['2026-12-04', 'b', 'done'],
  ])
  it('counts the day', () => {
    expect(dayStats(data, '2026-12-02')).toEqual({ n: 2, done: 1 })
  })
  it('today unfinished does not break the streak', () => {
    expect(streaks(data, '2026-12-05')).toEqual({ current: 2, best: 2 })
  })
  it('a past unfinished day breaks it', () => {
    expect(streaks(data, '2026-12-06')).toEqual({ current: 0, best: 2 })
  })
  it('rate excludes today', () => {
    expect(completionRate(data, '2026-12-05')).toBe(7 / 8)
    expect(completionRate(data, '2026-12-05', (t) => t.id === 'b')).toBe(3 / 4)
  })
})

describe('removeTask', () => {
  it('keeps history for older tasks and drops a task made today', () => {
    const tasks = [task('old', '2026-12-01'), task('new', '2026-12-07')]
    const out = removeTask(tasks, 'old', '2026-12-07')
    expect(out.find((t) => t.id === 'old')?.until).toBe('2026-12-07')
    expect(removeTask(tasks, 'new', '2026-12-07').map((t) => t.id)).toEqual(['old'])
  })
})

describe('validateBackup', () => {
  it('rejects junk and cleans tasks', () => {
    expect(() => validateBackup({ foo: 1 })).toThrow()
    const d = validateBackup({ tasks: [{ id: 'x', title: 'Read', from: '2026-12-01', days: [9], until: null }], months: { '2026-12': { d: {} }, bad: {} } })
    expect(d.tasks[0].days).toEqual(ALL_DAYS)
    expect(Object.keys(d.months)).toEqual(['2026-12'])
  })
})
