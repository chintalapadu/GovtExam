import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { Crumb, Empty, LangSwitch, LoadError, Loading, NoPaper } from '../components/Bits.jsx'
import Icon from '../components/Icon.jsx'
import Question, { LETTERS } from '../components/Question.jsx'
import { findBank, findSection, num, plural, useQuestions } from '../lib/content.js'
import { choiceOf, clearAnswer, getState, isRight, recordAnswers, setLast, toggleSaved, useStore } from '../lib/store.js'

const PER_PAGE = 20
const MODES = { all: 'All questions', new: 'Not answered', wrong: 'My mistakes', saved: 'Saved' }
const NONE = {
  all: 'No questions match',
  new: 'No unanswered questions here',
  wrong: 'No mistakes here',
  saved: 'Nothing saved here',
}

export default function Practice() {
  const { bankId } = useParams()
  const bank = findBank(bankId)
  return bank ? <Inner key={bankId} bank={bank} /> : <NoPaper />
}

function Inner({ bank }) {
  const [params, setParams] = useSearchParams()
  const { search } = useLocation()
  const section = findSection(bank, params.get('s'))
  const topic = section && params.get('t') !== null && section.topics[+params.get('t')] ? +params.get('t') : null
  const mode = MODES[params.get('mode')] ? params.get('mode') : 'all'
  const type = params.get('type') || ''
  const from = +params.get('from') || 0
  const to = +params.get('to') || 0
  const query = params.get('q') || ''
  const term = query.trim().toLowerCase()
  const [open, setOpen] = useState(false)
  const [round, setRound] = useState(0)
  const lang = useStore((s) => s.prefs.lang)
  const isNew = useStore((s) => !Object.keys(s.days).length)

  // Mistakes and saved only need the sections that hold some.
  const ids = useMemo(() => {
    if (section) return [section.id]
    const s = getState()
    const source = mode === 'wrong' ? s.answers[bank.id] || {} : mode === 'saved' ? s.saved[bank.id] || {} : null
    return bank.sections.map((x) => x.id).filter((id) => !source || (source[id] && Object.keys(source[id]).length))
  }, [bank, section, mode])
  const { questions, error, retry } = useQuestions(bank.id, ids)

  // The list is fixed until the filters change, so questions do not jump away once answered.
  const list = useMemo(() => {
    void round // pressing "Refresh list" rebuilds it
    if (!questions) return null
    const s = getState()
    const ans = s.answers[bank.id] || {}
    const sav = s.saved[bank.id] || {}
    return questions.filter((q) => {
      if (topic !== null && q.t !== topic) return false
      if (type && q.k !== type) return false
      if (bank.hasPages && (from || to)) {
        const [a, b = a] = q.p.split('-').map(Number)
        if ((from && b < from) || (to && a > to)) return false
      }
      const v = ans[q.s]?.[q.i]
      if (mode === 'new' && v !== undefined) return false
      if (mode === 'wrong' && (v === undefined || isRight(v))) return false
      if (mode === 'saved' && !sav[q.s]?.[q.i]) return false
      if (term) {
        const hay = [q.q, q.qt, ...q.o, ...(q.ot || [])].join(' ').toLowerCase()
        if (!hay.includes(term)) return false
      }
      return true
    })
  }, [questions, bank, topic, type, from, to, mode, term, round])

  const pages = Math.max(1, Math.ceil((list?.length || 0) / PER_PAGE))
  const page = Math.min(pages, Math.max(1, +params.get('page') || 1))
  const start = (page - 1) * PER_PAGE
  const shown = list?.slice(start, start + PER_PAGE)

  const change = (patch) => {
    const next = new URLSearchParams(params)
    if (!('page' in patch)) next.delete('page')
    for (const [k, v] of Object.entries(patch)) {
      if (v === '' || (k === 'mode' && v === 'all')) next.delete(k)
      else next.set(k, v)
    }
    setParams(next, { replace: true })
  }
  const turn = (p) => {
    change({ page: p === 1 ? '' : p })
    window.scrollTo(0, 0)
  }
  const parts = bank.mock ? Object.entries(bank.mock.parts).map(([k, v]) => [k, `${k}: ${v}`]) : bank.types?.map((t) => [t, t])
  const partLabel = bank.mock ? bank.mock.partLabel || 'Part' : 'Question type'

  // Active filters: [name, what removing it changes]
  const chips = [
    section && [section.name, { s: '', t: '' }],
    topic !== null && [section.topics[topic].name, { t: '' }],
    mode !== 'all' && [MODES[mode], { mode: '' }],
    type && [bank.mock ? `${partLabel} ${type}` : type, { type: '' }],
    bank.hasPages && (from || to) && [pageRange(from, to), { from: '', to: '' }],
    query && [`“${query}”`, { q: '' }],
  ].filter(Boolean)
  const clearAll = () => change({ s: '', t: '', mode: '', type: '', from: '', to: '', q: '' })

  const place = topic !== null ? section.topics[topic].name : section ? section.name : MODES[mode]
  useEffect(() => {
    setLast({
      path: `/paper/${bank.id}/practice${search}`, bank: bank.title,
      label: `${place}${page > 1 ? `, page ${page}` : ''}`,
    })
  }, [bank, search, place, page])

  return (
    <>
      <Crumb to={`/paper/${bank.id}`}>{bank.title}</Crumb>
      <h1 className="h-small">{place}</h1>

      <div className="toolbar">
        <button className={`btn small ghost${open ? ' on' : ''}`} aria-expanded={open} aria-controls="filters" onClick={() => setOpen(!open)}>
          <Icon name="filter" /> Filters{chips.length > 0 && <span className="badge">{chips.length}<span className="sr"> active</span></span>}
        </button>
        {bank.bilingual && <LangSwitch />}
        {chips.length > 0 && (
          <ul className="chips" aria-label="Active filters">
            {chips.map(([name, patch], i) => (
              <li key={i}>
                <button className="chip" aria-label={`Remove filter: ${name}`} onClick={() => change(patch)}>
                  <span>{name}</span><Icon name="close" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div id="filters" className="panel filters" hidden={!open}>
        {bank.sections.length > 1 && (
          <Select label={bank.sectionLabel} value={section?.id || ''} onPick={(s) => change({ s, t: '' })}
            options={bank.sections.map((s) => [s.id, `${s.name} (${num(s.count)})`])} />
        )}
        {section && section.topics.length > 1 && (
          <Select label="Topic" value={topic ?? ''} onPick={(t) => change({ t })}
            options={section.topics.map((t, i) => [i, `${t.name} (${t.count})`])} />
        )}
        <Select label="Show" value={mode} onPick={(m) => change({ mode: m })} options={Object.entries(MODES)} all={false} />
        {parts && <Select label={partLabel} value={type} onPick={(t) => change({ type: t })} options={parts} />}
        {bank.hasPages && (
          <fieldset>
            <legend>Book pages</legend>
            <div className="pages">
              <input type="number" min="1" inputMode="numeric" aria-label="From page" placeholder="From"
                value={from || ''} onChange={(e) => change({ from: e.target.value })} />
              <input type="number" min="1" inputMode="numeric" aria-label="To page" placeholder="To"
                value={to || ''} onChange={(e) => change({ to: e.target.value })} />
            </div>
          </fieldset>
        )}
        <WordSearch value={query} onSearch={(q) => change({ q })} />
        <div className="actions">
          <button className="btn small" onClick={() => setOpen(false)}>Show questions</button>
          {chips.length > 0 && <button className="link" onClick={clearAll}>Clear all</button>}
        </div>
      </div>

      {error ? <LoadError retry={retry} /> : !list ? <Loading /> : !list.length ? (
        <Empty title={NONE[mode]} action={<button className="btn" onClick={clearAll}>Clear filters</button>}>
          {from > to && to > 0 ? 'The “from” page is after the “to” page.' : 'Change the filters to see more.'}
        </Empty>
      ) : (
        <>
          <p className="muted count" aria-live="polite">
            {pages > 1 ? `${num(start + 1)}–${num(start + shown.length)} of ${num(list.length)} questions` : plural(list.length, 'question')}
            {isNew && '. Tap an option to check it.'}
          </p>
          {shown.map((q, n) => (
            <PracticeCard key={`${q.s}/${q.i}/${mode}/${round}`} bank={bank} q={q} lang={lang} no={start + n + 1}
              redo={mode === 'wrong'} showSection={!section} showTopic={topic === null} />
          ))}
          <div className="pager">
            <button className="btn ghost" disabled={page === 1} onClick={() => turn(page - 1)}>Previous</button>
            <label>Page
              <select value={page} onChange={(e) => turn(+e.target.value)}>
                {Array.from({ length: pages }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
              </select> of {num(pages)}
            </label>
            {page < pages
              ? <button className="btn" onClick={() => turn(page + 1)}>Next</button>
              : mode === 'new' || mode === 'wrong'
                ? <button className="btn" onClick={() => { setRound(round + 1); turn(1) }}><Icon name="redo" /> Refresh list</button>
                : <Link className="btn" to={`/paper/${bank.id}`}>Finish</Link>}
          </div>
        </>
      )}
    </>
  )
}

const pageRange = (from, to) => (!to ? `From page ${from}` : !from ? `Up to page ${to}` : `Pages ${from} to ${to}`)

function Select({ label, value, options, onPick, all = true }) {
  return (
    <label><span>{label}</span>
      <select value={value} onChange={(e) => onPick(e.target.value)}>
        {all && <option value="">All</option>}
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </label>
  )
}

/** Searches shortly after typing stops. */
function WordSearch({ value, onSearch }) {
  const [text, setText] = useState(value)
  const [known, setKnown] = useState(value)
  if (known !== value) { // changed from outside, such as by removing its chip
    setKnown(value)
    setText(value)
  }
  const search = useRef(onSearch)
  useEffect(() => { search.current = onSearch })
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  return (
    <label className="grow"><span>Words</span>
      <input type="search" value={text} placeholder="In the question or options"
        onChange={(e) => {
          const next = e.target.value
          setText(next)
          clearTimeout(timer.current)
          timer.current = setTimeout(() => search.current(next), 250)
        }} />
    </label>
  )
}

function PracticeCard({ bank, q, no, lang, redo, showSection, showTopic }) {
  const stored = useStore((s) => s.answers[bank.id]?.[q.s]?.[q.i])
  const saved = useStore((s) => s.saved[bank.id]?.[q.s]?.[q.i])
  // When redoing mistakes, the old wrong answer stays hidden until a new try.
  const [hidden, setHidden] = useState(redo)
  const chosen = hidden ? undefined : choiceOf(stored)
  const done = chosen !== undefined
  const sec = findSection(bank, q.s)
  const meta = [showSection && sec.name, showTopic && sec.topics[q.t].name, q.p && `Pages ${q.p}`]
    .filter(Boolean).join(' · ')

  const choose = (choice) => {
    recordAnswers(bank.id, [{ section: q.s, id: q.i, choice, answer: q.a }])
    setHidden(false)
  }
  const again = () => (redo ? setHidden(true) : clearAnswer(bank.id, q.s, q.i))

  return (
    <Question q={q} label={`Q${no}`} meta={meta} lang={lang} chosen={chosen} reveal={done} saved={saved}
      onSave={() => toggleSaved(bank.id, q.s, q.i)} onChoose={choose}>
      {done && (
        <div className="verdict">
          <span role="status" className={chosen === q.a ? 'ok' : 'no'}>
            {chosen === q.a ? 'Correct.' : `Wrong. The answer is ${LETTERS[q.a]}.`}
          </span>
          <button className="link" onClick={again}>Try again</button>
        </div>
      )}
    </Question>
  )
}
