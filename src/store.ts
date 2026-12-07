import { collection, doc, getDocs, onSnapshot, setDoc, writeBatch } from 'firebase/firestore'
import { db } from './firebase'
import { EMPTY, validateBackup, type Data, type Month, type Task } from './logic'

export interface SyncInfo {
  /** True while the data has not been confirmed by the server yet. */
  fromCache: boolean
  error?: string
}

export interface Store {
  kind: 'local' | 'cloud'
  id: string
  subscribe(cb: (data: Data, info: SyncInfo) => void): () => void
  saveTasks(tasks: Task[]): Promise<void>
  saveMonth(month: string, value: Month): Promise<void>
  replaceAll(data: Data): Promise<void>
}

const LOCAL_KEY = 'daily-routine:data'

export function readLocal(): Data {
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    return raw ? validateBackup(JSON.parse(raw)) : EMPTY
  } catch {
    return EMPTY
  }
}

/** Data kept in this browser only. */
export function localStore(): Store {
  let data = readLocal()
  const subs = new Set<(d: Data, i: SyncInfo) => void>()
  const commit = (next: Data) => {
    data = next
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(data))
    } catch {
      subs.forEach((f) => f(data, { fromCache: false, error: 'This browser refused to save. Free some space or use an account.' }))
      return
    }
    subs.forEach((f) => f(data, { fromCache: false }))
  }
  return {
    kind: 'local',
    id: 'local',
    subscribe(cb) {
      subs.add(cb)
      cb(data, { fromCache: false })
      return () => {
        subs.delete(cb)
      }
    },
    async saveTasks(tasks) {
      commit({ ...data, tasks })
    },
    async saveMonth(month, value) {
      commit({ ...data, months: { ...data.months, [month]: value } })
    },
    async replaceAll(next) {
      commit(next)
    },
  }
}

/** Data in Firestore at users/{uid}/data: one "routine" doc plus one "m-YYYY-MM" doc per month. */
export function cloudStore(uid: string): Store {
  if (!db) throw new Error('Firebase is not configured')
  const col = collection(db, 'users', uid, 'data')
  let last: Data = EMPTY
  return {
    kind: 'cloud',
    id: uid,
    subscribe(cb) {
      return onSnapshot(
        col,
        (snap) => {
          let tasks: Task[] = []
          const months: Record<string, Month> = {}
          snap.forEach((d) => {
            if (d.id === 'routine') tasks = (d.data().tasks as Task[]) ?? []
            else if (d.id.startsWith('m-')) months[d.id.slice(2)] = d.data() as Month
          })
          last = { tasks, months }
          cb(last, { fromCache: snap.metadata.fromCache })
        },
        (err) => cb(last, { fromCache: true, error: `Sync stopped: ${err.message}` }),
      )
    },
    saveTasks: (tasks) => setDoc(doc(col, 'routine'), { tasks }),
    saveMonth: (month, value) => setDoc(doc(col, `m-${month}`), value),
    async replaceAll(next) {
      const existing = await getDocs(col)
      const batch = writeBatch(col.firestore)
      existing.forEach((d) => {
        if (d.id.startsWith('m-') && !(d.id.slice(2) in next.months)) batch.delete(d.ref)
      })
      batch.set(doc(col, 'routine'), { tasks: next.tasks })
      for (const [m, v] of Object.entries(next.months)) batch.set(doc(col, `m-${m}`), v)
      await batch.commit()
    },
  }
}
