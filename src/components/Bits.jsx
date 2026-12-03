import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icon.jsx'
import { setPrefs, useStore } from '../lib/store.js'

/** Progress drawn as a row of answer-sheet bubbles. */
export function Bubbles({ value, total, count = 10 }) {
  const share = total ? value / total : 0
  const filled = share * count
  return (
    <span className="bubbles" role="img" aria-label={`${Math.round(share * 100)}% done`}>
      {Array.from({ length: count }, (_, i) => (
        <i key={i} style={{ '--fill': `${Math.max(0, Math.min(1, filled - i)) * 100}%` }} />
      ))}
    </span>
  )
}

export function Crumb({ to, children }) {
  return (
    <Link className="crumb" to={to}>
      <Icon name="back" /> {children}
    </Link>
  )
}

export function Empty({ title, children, action }) {
  return (
    <div className="empty">
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {action}
    </div>
  )
}

export function Loading() {
  return <p className="loading" role="status">Loading questions…</p>
}

export function LoadError({ retry }) {
  return (
    <Empty title="Questions did not load" action={<button className="btn" onClick={retry}>Try again</button>}>
      Check your internet connection.
    </Empty>
  )
}

export function LangSwitch() {
  const lang = useStore((s) => s.prefs.lang)
  return (
    <div className="seg" role="group" aria-label="Question language">
      {[['en', 'English'], ['te', 'తెలుగు'], ['both', 'Both']].map(([id, label]) => (
        <button key={id} aria-pressed={lang === id} onClick={() => setPrefs({ lang: id })}>{label}</button>
      ))}
    </div>
  )
}

export function Confirm({ title, children, yes, danger, onYes, onNo }) {
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog ref={ref} className="dialog" onCancel={(e) => { e.preventDefault(); onNo() }} aria-labelledby="dialog-title">
      <h2 id="dialog-title">{title}</h2>
      <p>{children}</p>
      <div className="row end">
        <button className="btn ghost" onClick={onNo}>Cancel</button>
        <button className={`btn${danger ? ' danger' : ''}`} onClick={onYes}>{yes}</button>
      </div>
    </dialog>
  )
}
