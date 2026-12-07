import { useEffect, useRef, type ReactNode } from 'react'
import { DOW } from './logic'

const svg = (d: ReactNode, w = 2.4) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
)

export const Icon = {
  check: svg(<path d="M5 12.5l4.5 4.5L19 7.5" />, 2.8),
  cross: svg(<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />, 2.8),
  plus: svg(<path d="M12 5v14M5 12h14" />, 2.6),
  more: svg(<><circle cx="12" cy="5.5" r="1.4" fill="currentColor" /><circle cx="12" cy="12" r="1.4" fill="currentColor" /><circle cx="12" cy="18.5" r="1.4" fill="currentColor" /></>),
  left: svg(<path d="M15 5l-7 7 7 7" />),
  right: svg(<path d="M9 5l7 7-7 7" />),
  today: svg(<><rect x="3.5" y="4.5" width="17" height="16" rx="3" /><path d="M3.5 9.5h17M8 2.5v4M16 2.5v4" /><path d="M8.5 15l2.2 2.2 4.8-4.8" /></>, 2),
  history: svg(<><path d="M4 12a8 8 0 1 0 2.4-5.7" /><path d="M4 4v4h4" /><path d="M12 8v4.5l3 2" /></>, 2),
  settings: svg(<><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>, 1.8),
}

/** Bottom sheet on phones, centred dialog on wider screens. */
export function Sheet({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', key)
    const first = ref.current?.querySelector<HTMLElement>('input,button')
    first?.focus()
    return () => {
      document.removeEventListener('keydown', key)
      prev?.focus?.()
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <div className="grab" aria-hidden="true" />
        <h2 className="sheet-title">{title}</h2>
        {children}
      </div>
    </div>
  )
}

export function DayChips({ value, onChange }: { value: number[]; onChange: (v: number[]) => void }) {
  const toggle = (i: number) => {
    if (value.includes(i)) {
      if (value.length > 1) onChange(value.filter((x) => x !== i))
    } else onChange([...value, i].sort())
  }
  return (
    <div className="chips" role="group" aria-label="Repeat on">
      {DOW.map((d, i) => (
        <button type="button" key={d} className="chip" aria-pressed={value.includes(i)} onClick={() => toggle(i)}>
          {d.slice(0, 2)}
        </button>
      ))}
    </div>
  )
}

export function Ring({ value, size = 96 }: { value: number; size?: number }) {
  const r = 42
  const c = 2 * Math.PI * r
  const full = value >= 1
  return (
    <svg className={`ring${full ? ' full' : ''}`} width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r={r} className="ring-track" />
      <circle cx="50" cy="50" r={r} className="ring-value" strokeDasharray={c} strokeDashoffset={c * (1 - value)} transform="rotate(-90 50 50)" />
      <text x="50" y="52" textAnchor="middle" dominantBaseline="middle">
        {Math.round(value * 100)}%
      </text>
    </svg>
  )
}
