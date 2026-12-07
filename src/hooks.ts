import { useCallback, useEffect, useState } from 'react'
import { dateKey } from './logic'

/** Today's date key; changes at midnight and when the app comes back to the foreground. */
export function useToday(): string {
  const [today, setToday] = useState(() => dateKey(new Date()))
  useEffect(() => {
    const tick = () => setToday(dateKey(new Date()))
    const timer = setInterval(tick, 30_000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  return today
}

export type Tab = 'today' | 'history' | 'settings' | 'install'
const TABS: Tab[] = ['today', 'history', 'settings', 'install']
const readTab = (): Tab => {
  const h = location.hash.slice(1) as Tab
  return TABS.includes(h) ? h : 'today'
}

export function useTab(): [Tab, (t: Tab) => void] {
  const [tab, setTab] = useState(readTab)
  useEffect(() => {
    const on = () => setTab(readTab())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const go = useCallback((t: Tab) => {
    location.hash = t === 'today' ? '' : t
    setTab(t)
    window.scrollTo({ top: 0 })
  }, [])
  return [tab, go]
}

interface InstallEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: string }>
}

export const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

// The browser can offer the install prompt before React mounts, so catch it from the start.
let early: InstallEvent | null = null
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  early = e as InstallEvent
})

/** Browser install prompt (Chrome, Edge, Android). iOS has no prompt: users add it from the Share menu. */
export function useInstall() {
  const [evt, setEvt] = useState<InstallEvent | null>(() => early)
  const [installed, setInstalled] = useState(
    () => matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true,
  )
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setEvt(e as InstallEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setEvt(null)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])
  const prompt = async () => {
    if (!evt) return
    await evt.prompt()
    await evt.userChoice
    early = null
    setEvt(null)
  }
  return { canPrompt: !!evt, installed, prompt }
}
