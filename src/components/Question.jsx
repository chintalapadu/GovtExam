import { lazy, Suspense } from 'react'
import Icon from './Icon.jsx'
import { LEVELS } from '../lib/content.js'

// The formula library is large, so only papers with formulas load it.
// If it cannot load, for example just after an update, show the plain text.
const MathText = lazy(() => import('./MathText.jsx').catch(() => ({ default: ({ text }) => text })))

export const LETTERS = ['A', 'B', 'C', 'D']

/** Texts to show for a question in the chosen language. Falls back to English. */
function texts(en, te, lang) {
  if (!te || lang === 'en') return [{ text: en, lang: 'en' }]
  if (lang === 'te') return [{ text: te, lang: 'te' }]
  return te === en ? [{ text: en, lang: 'en' }] : [{ text: en, lang: 'en' }, { text: te, lang: 'te' }]
}

function Text({ en, te, lang, math }) {
  if (math) return <span className="t t-en" lang="en"><Suspense fallback="…"><MathText text={en} /></Suspense></span>
  return texts(en, te, lang).map((t) => (
    <span key={t.lang} className={`t t-${t.lang}`} lang={t.lang}>{t.text}</span>
  ))
}

// A long set of clues or data, then the question itself in the last sentence.
const LONG = /^([\s\S]{90,}[.:;\n])\s+((?:[A-Z]|\p{Script=Telugu})[^.\n]{10,}\?)$/u

// Numbered clues, such as ". (2) ", start on a new line.
const inLines = (clues) => clues.replace(/([.:;])\s+(?=\((\d|[a-e])\)\s)/g, '$1\n')

/** Question text. In a long one the clues are plain and only the question at the end is bold. */
function Ask({ q, lang }) {
  if (q.m) return <Text en={q.q} math />
  return texts(q.q, q.qt, lang).map((t) => {
    const [, clues, ask] = t.text.match(LONG) || []
    return (
      <span key={t.lang} className={`t t-${t.lang}`} lang={t.lang}>
        {ask ? <><span className="clues">{inLines(clues)}</span><span className="ask">{ask}</span></> : t.text}
      </span>
    )
  })
}

/**
 * One question with its options.
 * level: show how hard it is, when known. reveal: show the right answer. chosen: option index the student picked.
 */
export default function Question({ q, label, meta, lang, chosen, reveal, level = true, onChoose, saved, onSave, children }) {
  return (
    <article className="q">
      <div className="q-head">
        <span className="q-no">{label}</span>
        <span className="q-meta">{meta}</span>
        {level && q.d && <span className="level">{LEVELS[q.d - 1]}</span>}
        {onSave && (
          <button className="icon-btn" aria-pressed={!!saved} aria-label={saved ? 'Remove from saved' : 'Save question'}
            title={saved ? 'Remove from saved' : 'Save question'} onClick={onSave}>
            <Icon name="bookmark" filled={saved} />
          </button>
        )}
      </div>
      <div className="q-text"><Ask q={q} lang={lang} /></div>
      <ul className="opts">
        {q.o.map((o, i) => {
          const right = reveal && i === q.a
          const wrong = reveal && !right && i === chosen
          const cls = `opt${right ? ' right' : wrong ? ' wrong' : !reveal && i === chosen ? ' picked' : ''}`
          const mark = right ? (i === chosen ? 'Your answer, correct' : 'Correct answer') : wrong ? 'Your answer, wrong' : ''
          const inside = (
            <>
              <span className="bub">{LETTERS[i]}</span>
              <span className="opt-t"><Text en={o} te={q.ot?.[i]} lang={lang} math={q.m} /></span>
              {mark && <span className="opt-mark"><Icon name={right ? 'tick' : 'close'} /> {mark}</span>}
            </>
          )
          return (
            <li key={i}>
              {/* An answered option stays focusable, so the keyboard does not lose its place. */}
              {onChoose
                ? <button className={cls} aria-pressed={chosen === i} aria-disabled={reveal} onClick={() => reveal || onChoose(i)}>{inside}</button>
                : <div className={cls}>{inside}</div>}
            </li>
          )
        })}
      </ul>
      {reveal && q.e && (
        <div className="why"><b>Why</b><Text en={q.e} te={q.et} lang={lang} math={q.m} /></div>
      )}
      {children}
    </article>
  )
}
