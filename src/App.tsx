import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { onAuthStateChanged, signOut, type User } from 'firebase/auth'
import { auth, cloudEnabled } from './firebase'
import { useTab, useToday, type Tab } from './hooks'
import { EMPTY, monthOf, newId, removeTask, toggleMark, type Data } from './logic'
import { cloudStore, localStore, readLocal, type Store } from './store'
import { History } from './History'
import { InstallPage } from './Install'
import { Settings } from './Settings'
import { SignIn } from './SignIn'
import { Today, type Actions } from './Today'
import { Icon } from './ui'

const MODE_KEY = 'daily-routine:mode'

export default function App() {
  const today = useToday()
  const [tab, go] = useTab()
  const [user, setUser] = useState<User | null>(null)
  const [authReady, setAuthReady] = useState(!cloudEnabled)
  const [localMode, setLocalMode] = useState(() => !cloudEnabled || localStorage.getItem(MODE_KEY) === 'local')
  const [data, setData] = useState<Data>(EMPTY)
  const [ready, setReady] = useState(false)
  const [toastMsg, setToastMsg] = useState('')
  const [sel, setSel] = useState(today)
  const [month, setMonth] = useState(today.slice(0, 7))
  const dataRef = useRef(data)
  dataRef.current = data

  const toast = useCallback((m: string) => setToastMsg(m), [])
  useEffect(() => {
    if (!toastMsg) return
    const t = setTimeout(() => setToastMsg(''), 4000)
    return () => clearTimeout(t)
  }, [toastMsg])

  useEffect(() => {
    if (!auth) return
    return onAuthStateChanged(auth, (u) => {
      setUser(u)
      setAuthReady(true)
    })
  }, [])

  // Follow the day forward at midnight if the user was looking at "today".
  const prevToday = useRef(today)
  useEffect(() => {
    if (prevToday.current === today) return
    setSel((s) => (s === prevToday.current ? today : s))
    setMonth((m) => (m === prevToday.current.slice(0, 7) ? today.slice(0, 7) : m))
    prevToday.current = today
  }, [today])

  const store: Store | null = useMemo(() => (user ? cloudStore(user.uid) : localMode ? localStore() : null), [user, localMode])

  useEffect(() => {
    if (!store) return
    setReady(false)
    setData(EMPTY)
    return store.subscribe((d, info) => {
      setData(d)
      setReady(true)
      if (info.error) toast(info.error)
      // First sign-in: carry over what was saved on this device before.
      if (store.kind === 'cloud' && !info.fromCache && d.tasks.length === 0) {
        const flag = `daily-routine:moved:${store.id}`
        const local = readLocal()
        if (local.tasks.length && !localStorage.getItem(flag)) {
          localStorage.setItem(flag, '1')
          store.replaceAll(local).then(() => toast("This device's routine was copied to your account."), () => localStorage.removeItem(flag))
        }
      }
    })
  }, [store, toast])

  const act: Actions = useMemo(() => {
    const fail = () => toast('Could not save. Check your connection.')
    const tasks = () => dataRef.current.tasks
    return {
      mark: (id, v) => store?.saveMonth(monthOf(today), toggleMark(dataRef.current, today, id, v)).catch(fail),
      addTask: (title, days) => store?.saveTasks([...tasks(), { id: newId(), title, days, from: today, until: null }]).catch(fail),
      editTask: (id, title, days) => store?.saveTasks(tasks().map((t) => (t.id === id ? { ...t, title, days } : t))).catch(fail),
      deleteTask: (id) => store?.saveTasks(removeTask(tasks(), id, today)).catch(fail),
    }
  }, [store, today, toast])

  if (tab === 'install') return <InstallPage onOpen={() => go('today')} />

  if (!authReady) return <div className="splash"><img src={`${import.meta.env.BASE_URL}logo.svg`} alt="" width={72} height={72} /></div>

  if (!store) {
    return (
      <SignIn
        onLocal={() => {
          localStorage.setItem(MODE_KEY, 'local')
          setLocalMode(true)
        }}
      />
    )
  }

  const nav: [Tab, string, ReactNode][] = [
    ['today', 'Today', Icon.today],
    ['history', 'History', Icon.history],
    ['settings', 'Settings', Icon.settings],
  ]

  return (
    <div className="app">
      <header className="bar">
        <div className="brand">
          <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="" width={30} height={30} />
          <span>Daily Routine</span>
        </div>
        <nav className="tabs">
          {nav.map(([t, label, icon]) => (
            <button key={t} className="tab" aria-current={tab === t ? 'page' : undefined} onClick={() => go(t)}>
              {icon}
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </header>

      <main>
        {!ready ? (
          <div className="page"><div className="card loading">Loading your routine…</div></div>
        ) : tab === 'today' ? (
          <Today
            data={data}
            today={today}
            act={act}
            onPickDay={(k) => {
              setSel(k)
              setMonth(k.slice(0, 7))
              go('history')
            }}
          />
        ) : tab === 'history' ? (
          <History data={data} today={today} sel={sel} setSel={setSel} month={month} setMonth={setMonth} />
        ) : (
          <Settings
            user={user}
            data={data}
            toast={toast}
            onReplace={(d) => store.replaceAll(d)}
            onSignIn={() => {
              localStorage.removeItem(MODE_KEY)
              setLocalMode(false)
            }}
            onSignOut={() => {
              localStorage.removeItem(MODE_KEY)
              setLocalMode(false)
              if (auth) signOut(auth)
            }}
          />
        )}
      </main>

      <div className={`toast${toastMsg ? ' show' : ''}`} role="status" aria-live="polite">
        {toastMsg}
      </div>
    </div>
  )
}
