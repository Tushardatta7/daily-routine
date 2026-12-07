// Pure data logic: no React, no storage. Every date is a local "YYYY-MM-DD" key.

export type Mark = 'done' | 'miss'
export type Status = Mark | 'auto' | 'open'

export interface Task {
  id: string
  title: string
  /** Weekdays the task repeats on, 0 = Sunday. */
  days: number[]
  /** First day the task exists. */
  from: string
  /** Day the task was deleted (exclusive). Null while active. */
  until: string | null
}

/** One month of marks: day-of-month ("07") -> task id -> mark. */
export interface Month {
  d: Record<string, Record<string, Mark>>
}

export interface Data {
  tasks: Task[]
  /** Keyed by "YYYY-MM". */
  months: Record<string, Month>
}

export const EMPTY: Data = { tasks: [], months: {} }
export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6]
export const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const pad = (n: number) => String(n).padStart(2, '0')

export function dateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function parseKey(k: string): Date {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(k: string, n: number): string {
  const d = parseKey(k)
  d.setDate(d.getDate() + n)
  return dateKey(d)
}

export const monthOf = (k: string) => k.slice(0, 7)

export function applies(t: Task, k: string): boolean {
  return t.from <= k && (!t.until || k < t.until) && t.days.includes(parseKey(k).getDay())
}

export function markOf(data: Data, k: string, id: string): Mark | undefined {
  return data.months[monthOf(k)]?.d?.[k.slice(8)]?.[id]
}

/** A day that has ended with no mark counts as incomplete ("auto"). */
export function statusOf(data: Data, t: Task, k: string, today: string): Status {
  return markOf(data, k, t.id) ?? (k < today ? 'auto' : 'open')
}

export function dayStats(data: Data, k: string) {
  let n = 0
  let done = 0
  for (const t of data.tasks) {
    if (!applies(t, k)) continue
    n++
    if (markOf(data, k, t.id) === 'done') done++
  }
  return { n, done }
}

export function earliest(data: Data): string | null {
  let e: string | null = null
  for (const t of data.tasks) if (!e || t.from < e) e = t.from
  return e
}

/** Returns the new month document after toggling a mark. Same mark again clears it. */
export function toggleMark(data: Data, k: string, id: string, v: Mark): Month {
  const old = data.months[monthOf(k)]
  const dd = k.slice(8)
  const day = { ...(old?.d?.[dd] ?? {}) }
  if (day[id] === v) delete day[id]
  else day[id] = v
  return { d: { ...(old?.d ?? {}), [dd]: day } }
}

/** A day counts toward a streak when every scheduled task is done. Days with nothing scheduled are skipped. Today only adds, never breaks. */
export function streaks(data: Data, today: string) {
  const e = earliest(data)
  let best = 0
  let run = 0
  if (!e) return { current: 0, best: 0 }
  for (let k = e; k <= today; k = addDays(k, 1)) {
    const s = dayStats(data, k)
    if (!s.n) continue
    if (s.done === s.n) best = Math.max(best, ++run)
    else if (k < today) run = 0
  }
  return { current: run, best }
}

/** Completion rate over the `span` days before today (today excluded). Null when nothing was scheduled. */
export function completionRate(data: Data, today: string, filter: (t: Task) => boolean = () => true, span = 30): number | null {
  const e = earliest(data)
  let n = 0
  let done = 0
  for (let i = 1; i <= span; i++) {
    const k = addDays(today, -i)
    if (!e || k < e) break
    for (const t of data.tasks) {
      if (!filter(t) || !applies(t, k)) continue
      n++
      if (markOf(data, k, t.id) === 'done') done++
    }
  }
  return n ? done / n : null
}

export function daysText(days: number[]): string {
  if (days.length === 7) return 'Every day'
  if (days.length === 5 && !days.includes(0) && !days.includes(6)) return 'Weekdays'
  if (days.length === 2 && days.includes(0) && days.includes(6)) return 'Weekends'
  return days.map((i) => DOW[i]).join(', ')
}

export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

/** Delete keeps history: a task created today disappears, an older one is closed from today. */
export function removeTask(tasks: Task[], id: string, today: string): Task[] {
  const t = tasks.find((x) => x.id === id)
  if (!t) return tasks
  if (t.from >= today) return tasks.filter((x) => x.id !== id)
  return tasks.map((x) => (x.id === id ? { ...x, until: today } : x))
}

/** Checks a parsed backup file and returns clean data, or throws. */
export function validateBackup(raw: unknown): Data {
  const r = raw as Partial<Data>
  if (!r || !Array.isArray(r.tasks) || typeof r.months !== 'object' || r.months === null) throw new Error('Not a Daily Routine backup file.')
  const key = /^\d{4}-\d{2}-\d{2}$/
  const tasks = r.tasks.map((t) => {
    if (!t || typeof t.id !== 'string' || typeof t.title !== 'string' || !key.test(t.from)) throw new Error('A task in the file is damaged.')
    const days = Array.isArray(t.days) ? t.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6) : ALL_DAYS
    return { id: t.id, title: t.title.slice(0, 120), days: days.length ? days : ALL_DAYS, from: t.from, until: t.until && key.test(t.until) ? t.until : null }
  })
  const months: Record<string, Month> = {}
  for (const [m, v] of Object.entries(r.months)) {
    if (!/^\d{4}-\d{2}$/.test(m) || !v || typeof v.d !== 'object') continue
    months[m] = v as Month
  }
  return { tasks, months }
}
