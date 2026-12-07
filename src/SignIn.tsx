import { useState } from 'react'
import { GoogleAuthProvider, createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup } from 'firebase/auth'
import { auth } from './firebase'

function friendly(e: unknown): string {
  const code = (e as { code?: string }).code ?? ''
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) return 'Email or password is wrong.'
  if (code.includes('email-already-in-use')) return 'An account with this email already exists. Sign in instead.'
  if (code.includes('weak-password')) return 'Use at least 6 characters for the password.'
  if (code.includes('invalid-email')) return 'That email address does not look right.'
  if (code.includes('popup-closed') || code.includes('cancelled-popup')) return ''
  if (code.includes('popup-blocked')) return 'The sign-in window was blocked. Use email and password instead.'
  if (code.includes('network')) return 'No internet connection.'
  if (code.includes('unauthorized-domain')) return 'This website is not allowed in Firebase yet. Add it under Authentication → Settings → Authorized domains.'
  if (code.includes('operation-not-allowed')) return 'This sign-in method is turned off in Firebase.'
  return 'Sign-in failed. Try again.'
}

export function SignIn({ onLocal }: { onLocal: () => void }) {
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const run = async (f: () => Promise<unknown>) => {
    setBusy(true)
    setMsg('')
    try {
      await f()
    } catch (e) {
      setMsg(friendly(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="signin">
      <div className="signin-card card">
        <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="" width={64} height={64} />
        <h1>Daily Routine</h1>
        <p className="muted">Sign in so your routine and history stay in sync on your phone and computer.</p>

        <button className="btn google" disabled={busy} onClick={() => run(() => signInWithPopup(auth!, new GoogleAuthProvider()))}>
          <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
            <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
            <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
            <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
            <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
          </svg>
          Continue with Google
        </button>

        <div className="or"><span>or</span></div>

        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault()
            run(() => (mode === 'in' ? signInWithEmailAndPassword(auth!, email.trim(), pass) : createUserWithEmailAndPassword(auth!, email.trim(), pass)))
          }}
        >
          <label className="field">
            <span>Email</span>
            <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="field">
            <span>Password</span>
            <input type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} required minLength={6} value={pass} onChange={(e) => setPass(e.target.value)} />
          </label>
          {msg && <p className="error" role="alert">{msg}</p>}
          <button className="btn wide" disabled={busy}>
            {mode === 'in' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <div className="signin-links">
          <button className="link" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>
            {mode === 'in' ? 'New here? Create an account' : 'Have an account? Sign in'}
          </button>
          {mode === 'in' && (
            <button
              className="link"
              onClick={() => {
                if (!email.trim()) return setMsg('Type your email first, then tap "Forgot password".')
                run(async () => {
                  await sendPasswordResetEmail(auth!, email.trim())
                  setMsg('Password reset email sent. Check your inbox.')
                })
              }}
            >
              Forgot password
            </button>
          )}
        </div>
        <button className="link quiet" onClick={onLocal}>
          Use without an account (this device only)
        </button>
      </div>
    </div>
  )
}
