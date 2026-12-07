import { useRef, useState } from 'react'
import type { User } from 'firebase/auth'
import { cloudEnabled } from './firebase'
import { isIos, useInstall } from './hooks'
import { dateKey, validateBackup, type Data } from './logic'
import { Sheet } from './ui'

interface Props {
  user: User | null
  data: Data
  onReplace: (d: Data) => Promise<void>
  onSignIn: () => void
  onSignOut: () => void
  toast: (m: string) => void
}

export function Settings({ user, data, onReplace, onSignIn, onSignOut, toast }: Props) {
  const install = useInstall()
  const file = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<Data | null>(null)
  const repo = import.meta.env.VITE_REPO_URL

  const exportData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `daily-routine-backup-${dateKey(new Date())}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  const pick = async (f: File | undefined) => {
    if (!f) return
    try {
      setPending(validateBackup(JSON.parse(await f.text())))
    } catch (e) {
      toast(e instanceof Error && e.message.includes('backup') ? e.message : 'That file could not be read.')
    }
    if (file.current) file.current.value = ''
  }

  return (
    <div className="page">
      <section className="card">
        <h2>Account</h2>
        {user ? (
          <>
            <p>
              Signed in as <b>{user.email ?? user.displayName}</b>. Your routine syncs across all your devices, and works offline too.
            </p>
            <button className="btn ghost" onClick={onSignOut}>
              Sign out
            </button>
          </>
        ) : (
          <>
            <p>Your data is saved on this device only. {cloudEnabled ? 'Sign in to keep it safe and use it on your phone and computer.' : 'Cloud sync is not set up for this copy of the app.'}</p>
            {cloudEnabled && (
              <button className="btn" onClick={onSignIn}>
                Sign in to sync
              </button>
            )}
          </>
        )}
      </section>

      <section className="card">
        <h2>Install the app</h2>
        {install.installed ? (
          <p>Installed. Open it from your home screen or app list.</p>
        ) : install.canPrompt ? (
          <>
            <p>Install Daily Routine to open it like any other app, even offline.</p>
            <button className="btn" onClick={install.prompt}>
              Install
            </button>
          </>
        ) : isIos() ? (
          <ol className="steps">
            <li>Open this page in <b>Safari</b>.</li>
            <li>Tap the <b>Share</b> button.</li>
            <li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li>
          </ol>
        ) : (
          <ul className="steps">
            <li><b>Android:</b> Chrome menu ⋮ → <b>Add to Home screen</b> or <b>Install app</b>.</li>
            <li><b>Windows, Mac, Linux:</b> in Chrome or Edge, click the install icon at the right end of the address bar.</li>
            <li><b>iPhone, iPad:</b> Safari → Share → <b>Add to Home Screen</b>.</li>
          </ul>
        )}
      </section>

      <section className="card">
        <h2>Backup</h2>
        <p>Download all your tasks and history as a file, or restore from one.</p>
        <div className="row-btns">
          <button className="btn ghost" onClick={exportData}>
            Download backup
          </button>
          <button className="btn ghost" onClick={() => file.current?.click()}>
            Restore from file
          </button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => pick(e.target.files?.[0])} />
        </div>
      </section>

      <p className="foot">
        Daily Routine · free and open source
        {repo && (
          <>
            {' · '}
            <a href={repo} target="_blank" rel="noreferrer">
              Source on GitHub
            </a>
          </>
        )}
      </p>

      <Sheet open={!!pending} title="Restore backup?" onClose={() => setPending(null)}>
        <p>
          This replaces everything now in the app with the file's {pending?.tasks.length ?? 0} tasks and {Object.keys(pending?.months ?? {}).length} months of history.
        </p>
        <div className="form-actions">
          <span className="spacer" />
          <button className="btn ghost" onClick={() => setPending(null)}>
            Cancel
          </button>
          <button
            className="btn danger"
            onClick={async () => {
              const d = pending!
              setPending(null)
              try {
                await onReplace(d)
                toast('Backup restored.')
              } catch {
                toast('Restore failed. Check your connection and try again.')
              }
            }}
          >
            Replace
          </button>
        </div>
      </Sheet>
    </div>
  )
}
