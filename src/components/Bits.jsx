import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icon.jsx'
import { num } from '../lib/content.js'
import { setPrefs, useStore } from '../lib/store.js'

/** Progress drawn as a row of answer-sheet bubbles. */
function Bubbles({ value, total }) {
  const filled = (value / total) * 10
  return (
    <span className="bubbles" aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => (
        <i key={i} style={{ '--fill': `${Math.max(0, Math.min(1, filled - i)) * 100}%` }} />
      ))}
    </span>
  )
}

/** Text of a list row: a name, an optional small line, and progress once there is some. */
export function RowText({ title, te, sub, done = 0, total }) {
  return (
    <span className="row-text">
      <b>{title}</b>
      {te && <small lang="te">{te}</small>}
      {sub && <small>{sub}</small>}
      {done > 0 && <small className="done-line"><Bubbles value={done} total={total} /> {num(done)} of {num(total)} done</small>}
    </span>
  )
}

/** One line of a list that opens a page. */
export function RowLink({ to, end, ...text }) {
  return (
    <Link className="line" to={to}>
      <RowText {...text} />
      {end !== undefined && <span className="n">{end}</span>}
      <Icon name="next" />
    </Link>
  )
}

export function Crumb({ to, children }) {
  return (
    <Link className="crumb" to={to}>
      <Icon name="back" /> <span>{children}</span>
    </Link>
  )
}

export function Empty({ title, children, action }) {
  return (
    <div className="empty">
      <h1>{title}</h1>
      {children && <p>{children}</p>}
      {action}
    </div>
  )
}

export function NoPaper() {
  return <Empty title="Paper not found" action={<Link className="btn" to="/">See all papers</Link>} />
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

export function Search({ label, value, onChange, placeholder = label }) {
  return (
    <label className="search">
      <Icon name="search" />
      <span className="sr">{label}</span>
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </label>
  )
}

/** A row of buttons where one is on. options: [[value, label]] */
export function Switch({ label, options, value, onPick }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([id, text]) => (
        <button key={id} aria-pressed={value === id} onClick={() => onPick(id)}>{text}</button>
      ))}
    </div>
  )
}

const LANGS = [['en', 'English'], ['te', <span key="te" lang="te">తెలుగు</span>], ['both', 'Both']]

export function LangSwitch() {
  const lang = useStore((s) => s.prefs.lang)
  return <Switch label="Question language" options={LANGS} value={lang} onPick={(id) => setPrefs({ lang: id })} />
}

/** Radio buttons drawn as pills, or as cards with a picture. options: [[value, label]] */
export function Choice({ label, options, value, onPick, className = '', picture }) {
  return (
    <fieldset className={`pick ${className}`}>
      <legend>{label}</legend>
      {options.map(([v, text]) => (
        <label key={v}>
          <input type="radio" name={label} checked={value === v} onChange={() => onPick(v)} />
          {picture?.(v)}
          <span>{text}</span>
        </label>
      ))}
    </fieldset>
  )
}

/** Modal window. Escape, and a click outside it, close it. */
export function Dialog({ title, className = '', onClose, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog ref={ref} className={`dialog ${className}`} aria-labelledby="dialog-title"
      onCancel={(e) => { e.preventDefault(); onClose() }} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="dialog-in">
        <h2 id="dialog-title">{title}</h2>
        {children}
      </div>
    </dialog>
  )
}

export function Confirm({ title, children, yes, danger, onYes, onNo }) {
  return (
    <Dialog title={title} onClose={onNo}>
      <p>{children}</p>
      <div className="actions end">
        <button className="btn ghost" onClick={onNo}>Cancel</button>
        <button className={`btn${danger ? ' danger' : ''}`} onClick={onYes}>{yes}</button>
      </div>
    </Dialog>
  )
}
