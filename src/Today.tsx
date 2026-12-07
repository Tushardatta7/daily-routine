import { useState } from 'react'
import { ALL_DAYS, DOW, addDays, applies, dayStats, daysText, markOf, parseKey, type Data, type Mark, type Task } from './logic'
import { DayChips, Icon, Ring, Sheet } from './ui'
import { cellStyle } from './History'

export interface Actions {
  mark(id: string, v: Mark): void
  addTask(title: string, days: number[]): void
  editTask(id: string, title: string, days: number[]): void
  deleteTask(id: string): void
}

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

type Draft = { id: string | null; title: string; days: number[]; confirm: boolean }

export function Today({ data, today, act, onPickDay }: { data: Data; today: string; act: Actions; onPickDay: (k: string) => void }) {
  const [draft, setDraft] = useState<Draft | null>(null)
  const active = data.tasks.filter((t) => !t.until)
  const on = active.filter((t) => applies(t, today))
  const off = active.filter((t) => !applies(t, today))
  const todo = on.filter((t) => !markOf(data, today, t.id))
  const done = on.filter((t) => markOf(data, today, t.id) === 'done')
  const missed = on.filter((t) => markOf(data, today, t.id) === 'miss')
  const p = on.length ? done.length / on.length : 0

  const save = () => {
    if (!draft) return
    const title = draft.title.trim().slice(0, 120)
    if (!title) return
    if (draft.id) act.editTask(draft.id, title, draft.days)
    else act.addTask(title, draft.days)
    setDraft(null)
  }

  const row = (t: Task) => {
    const m = markOf(data, today, t.id)
    const isOn = applies(t, today)
    return (
      <li key={t.id} className={`task ${m ?? ''}`}>
        <div className="task-text">
          <span className="task-title">{t.title}</span>
          <span className="task-sub">{daysText(t.days)}</span>
        </div>
        {isOn && (
          <>
            <button className="mk ok" aria-pressed={m === 'done'} aria-label={`Mark "${t.title}" complete`} onClick={() => act.mark(t.id, 'done')}>
              {Icon.check}
            </button>
            <button className="mk no" aria-pressed={m === 'miss'} aria-label={`Mark "${t.title}" incomplete`} onClick={() => act.mark(t.id, 'miss')}>
              {Icon.cross}
            </button>
          </>
        )}
        <button className="mk plain" aria-label={`Edit "${t.title}"`} onClick={() => setDraft({ id: t.id, title: t.title, days: [...t.days], confirm: false })}>
          {Icon.more}
        </button>
      </li>
    )
  }

  const group = (label: string, list: Task[], cls = '') =>
    list.length > 0 && (
      <section className={`group ${cls}`}>
        <h3 className="group-h">
          {label} <span>{list.length}</span>
        </h3>
        <ul className="tasks">{list.map(row)}</ul>
      </section>
    )

  return (
    <div className="page has-fab">
      <section className="hero card">
        <div className="hero-top">
          <div>
            <p className="eyebrow">{greeting()}</p>
            <h1 className="hero-date">{parseKey(today).toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' })}</h1>
            <p className="hero-line">
              {!on.length
                ? 'Nothing scheduled today.'
                : todo.length
                  ? `${done.length} of ${on.length} done · ${todo.length} left`
                  : done.length === on.length
                    ? 'All done today. Great work!'
                    : `${done.length} of ${on.length} done · all marked`}
            </p>
          </div>
          <Ring value={p} />
        </div>
        <div className="week" aria-label="Last 7 days">
          {Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((k) => {
            const s = dayStats(data, k)
            return (
              <button key={k} className={`wk${k === today ? ' now' : ''}`} onClick={() => onPickDay(k)} aria-label={`${parseKey(k).toDateString()}: ${s.done} of ${s.n} done`}>
                <span>{DOW[parseKey(k).getDay()].slice(0, 1)}</span>
                <i style={cellStyle(data, k, today)}>{parseKey(k).getDate()}</i>
              </button>
            )
          })}
        </div>
      </section>

      {!active.length && (
        <div className="empty card">
          <p className="empty-h">Start your daily routine</p>
          <p>Add the things you want to do every day, like a morning walk, reading or prayer. Tick them when done, cross them if skipped. Anything left unmarked counts as incomplete at midnight.</p>
          <button className="btn" onClick={() => setDraft({ id: null, title: '', days: [...ALL_DAYS], confirm: false })}>
            {Icon.plus} Add first task
          </button>
        </div>
      )}
      {group('To do', todo)}
      {group('Completed', done, 'g-ok')}
      {group('Incomplete', missed, 'g-bad')}
      {group('Not scheduled today', off, 'g-off')}

      <button className="fab" onClick={() => setDraft({ id: null, title: '', days: [...ALL_DAYS], confirm: false })}>
        {Icon.plus}
        <span>Add task</span>
      </button>

      <Sheet open={!!draft} title={draft?.id ? 'Edit task' : 'New daily task'} onClose={() => setDraft(null)}>
        {draft && (
          <form
            className="form"
            onSubmit={(e) => {
              e.preventDefault()
              save()
            }}
          >
            <label className="field">
              <span>Task</span>
              <input type="text" value={draft.title} maxLength={120} placeholder="e.g. Morning walk 30 min" onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            </label>
            <div className="field">
              <span>Repeat on · {daysText(draft.days)}</span>
              <DayChips value={draft.days} onChange={(days) => setDraft({ ...draft, days })} />
            </div>
            <div className="form-actions">
              {draft.id && (
                <button
                  type="button"
                  className="btn danger-text"
                  onClick={() => {
                    if (!draft.confirm) return setDraft({ ...draft, confirm: true })
                    act.deleteTask(draft.id!)
                    setDraft(null)
                  }}
                >
                  {draft.confirm ? 'Tap again to delete' : 'Delete'}
                </button>
              )}
              <span className="spacer" />
              <button type="button" className="btn ghost" onClick={() => setDraft(null)}>
                Cancel
              </button>
              <button type="submit" className="btn" disabled={!draft.title.trim()}>
                Save
              </button>
            </div>
            {draft.confirm && <p className="hint">Past history of this task is kept.</p>}
          </form>
        )}
      </Sheet>
    </div>
  )
}
