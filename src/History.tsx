import type { CSSProperties } from 'react'
import { DOW, applies, completionRate, dateKey, dayStats, earliest, parseKey, statusOf, streaks, type Data, type Status } from './logic'
import { Icon } from './ui'

/** Day colour: green by share done; light red when nothing was done; plain for future or empty days. */
export function cellStyle(data: Data, k: string, today: string): CSSProperties {
  const s = dayStats(data, k)
  if (!s.n || k > today) return {}
  if (k === today && s.done < s.n) return s.done ? { background: `color-mix(in srgb, var(--ok) ${Math.round(18 + (s.done / s.n) * 50)}%, #fff)` } : {}
  if (!s.done) return { background: 'var(--bad-soft)', color: 'var(--bad)' }
  const r = s.done / s.n
  return { background: `color-mix(in srgb, var(--ok) ${Math.round(22 + r * 78)}%, #fff)`, color: r > 0.7 ? '#fff' : 'var(--ink)' }
}

const LABEL: Record<Status, string> = { done: 'Completed', miss: 'Incomplete', auto: 'Incomplete · not marked', open: 'Pending' }
const pct = (r: number | null) => (r === null ? '–' : `${Math.round(r * 100)}%`)

export function History({ data, today, sel, setSel, month, setMonth }: { data: Data; today: string; sel: string; setSel: (k: string) => void; month: string; setMonth: (m: string) => void }) {
  const st = streaks(data, today)
  const r30 = completionRate(data, today)
  const [y, m] = month.split('-').map(Number)
  const first = new Date(y, m - 1, 1)
  const daysIn = new Date(y, m, 0).getDate()
  const start = earliest(data)
  const shift = (n: number) => setMonth(dateKey(new Date(y, m - 1 + n, 1)).slice(0, 7))
  const dayTasks = data.tasks.filter((t) => applies(t, sel))
  const ds = dayStats(data, sel)
  const active = data.tasks.filter((t) => !t.until)

  return (
    <div className="page">
      <div className="stats">
        <div className="card stat">
          <b>{st.current}</b>
          <span>Current streak</span>
        </div>
        <div className="card stat">
          <b>{st.best}</b>
          <span>Best streak</span>
        </div>
        <div className="card stat">
          <b>{pct(r30)}</b>
          <span>Last 30 days</span>
        </div>
      </div>

      <section className="card cal-card">
        <div className="cal-head">
          <button className="icon-btn" onClick={() => shift(-1)} aria-label="Previous month">
            {Icon.left}
          </button>
          <h2>{first.toLocaleDateString('en', { month: 'long', year: 'numeric' })}</h2>
          <button className="icon-btn" onClick={() => shift(1)} disabled={month >= today.slice(0, 7)} aria-label="Next month">
            {Icon.right}
          </button>
        </div>
        <div className="cal">
          {DOW.map((d) => (
            <div key={d} className="cal-dow">
              {d.slice(0, 1)}
            </div>
          ))}
          {Array.from({ length: first.getDay() }, (_, i) => (
            <div key={`b${i}`} />
          ))}
          {Array.from({ length: daysIn }, (_, i) => {
            const k = `${month}-${String(i + 1).padStart(2, '0')}`
            const off = k > today || !start || k < start
            const s = dayStats(data, k)
            return (
              <button key={k} className={`cal-day${k === today ? ' now' : ''}${k === sel ? ' sel' : ''}`} disabled={off} style={off ? undefined : cellStyle(data, k, today)} onClick={() => setSel(k)} aria-label={`${parseKey(k).toDateString()}${s.n ? `: ${s.done} of ${s.n} done` : ''}`}>
                <span>{i + 1}</span>
                {!off && s.n > 0 && <small>{`${s.done}/${s.n}`}</small>}
              </button>
            )
          })}
        </div>
        <div className="legend">
          <span><i style={{ background: 'var(--ok)' }} />All done</span>
          <span><i style={{ background: 'color-mix(in srgb, var(--ok) 45%, #fff)' }} />Some done</span>
          <span><i style={{ background: 'var(--bad-soft)', border: '1px solid #f5c2bd' }} />None done</span>
        </div>
      </section>

      <section className="card day-card">
        <h2>{parseKey(sel).toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</h2>
        <p className="muted">{dayTasks.length ? `${ds.done} of ${ds.n} completed${sel === today ? ' so far' : ''}` : 'No tasks were scheduled on this day.'}</p>
        {dayTasks.length > 0 && (
          <ul className="day-list">
            {dayTasks.map((t) => {
              const s = statusOf(data, t, sel, today)
              return (
                <li key={t.id}>
                  <span className={`dot ${s}`} aria-hidden="true">{s === 'done' ? Icon.check : s === 'open' ? null : Icon.cross}</span>
                  <span className="day-title">{t.title}</span>
                  <span className={`tag ${s}`}>{LABEL[s]}</span>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {active.length > 0 && (
        <section className="card">
          <h2>Each task · last 30 days</h2>
          <div className="bars">
            {active.map((t) => {
              const r = completionRate(data, today, (x) => x.id === t.id)
              return (
                <div className="bar-row" key={t.id}>
                  <span className="bar-name">{t.title}</span>
                  <b>{pct(r)}</b>
                  <div className="meter">
                    <i style={{ width: `${r === null ? 0 : Math.round(r * 100)}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
          <p className="hint">Today is counted after it ends.</p>
        </section>
      )}
    </div>
  )
}
