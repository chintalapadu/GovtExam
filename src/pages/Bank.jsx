import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Bubbles, Confirm, Crumb, Empty, LangSwitch } from '../components/Bits.jsx'
import Icon from '../components/Icon.jsx'
import { findBank, num } from '../lib/content.js'
import { startTest } from '../lib/tests.js'
import { bankTally, countSaved, tally, useStore } from '../lib/store.js'

export default function Bank() {
  const { bankId } = useParams()
  const bank = findBank(bankId)
  const answers = useStore((s) => s.answers[bankId])
  const saved = useStore((s) => s.saved[bankId])
  if (!bank) return <Empty title="Paper not found" action={<Link className="btn" to="/">Go to papers</Link>} />
  const t = bankTally(answers)
  const savedCount = countSaved(saved)
  const base = `/paper/${bank.id}/practice`

  return (
    <>
      <Crumb to="/">Papers</Crumb>
      <div className="page-head">
        <div>
          <p className="card-tag">{bank.tag}</p>
          <h1>{bank.title}</h1>
          <p className="lead">{bank.blurb}</p>
        </div>
        {bank.bilingual && <LangSwitch />}
      </div>
      <div className="stats">
        <div><b>{num(bank.count)}</b><span>questions</span></div>
        <div><b>{num(t.done)}</b><span>answered</span></div>
        <div><b>{t.done ? `${Math.round((t.right / t.done) * 100)}%` : '–'}</b><span>correct</span></div>
      </div>
      <div className="row">
        {!bank.mock && <Link className="btn" to={`/paper/${bank.id}/new-test`}><Icon name="clock" /> Take a timed test</Link>}
        <Link className={`btn${bank.mock ? '' : ' ghost'}`} to={`${base}?mode=new`}>Practise new questions</Link>
        {t.wrong > 0 && <Link className="btn ghost" to={`${base}?mode=wrong`}>Redo mistakes ({num(t.wrong)})</Link>}
        {savedCount > 0 && <Link className="btn ghost" to={`${base}?mode=saved`}>Saved ({num(savedCount)})</Link>}
      </div>
      {bank.mock ? <Mocks bank={bank} /> : <Sections key={bank.id} bank={bank} answers={answers} />}
    </>
  )
}

function Sections({ bank, answers }) {
  const [open, setOpen] = useState(bank.sections.length === 1 ? bank.sections[0].id : null)
  return (
    <section>
      <h2 className="h-sec">{bank.sectionLabel}</h2>
      <ul className="sections">
        {bank.sections.map((s) => {
          const t = tally(answers?.[s.id])
          const isOpen = open === s.id
          return (
            <li key={s.id} className={isOpen ? 'open' : ''}>
              <button className="sec-btn" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : s.id)}>
                <span className="sec-name">
                  <b>{s.name}</b>
                  {s.nameTe && <small lang="te">{s.nameTe}</small>}
                  <small>{num(s.count)} questions · {s.topics.length} {s.topics.length === 1 ? 'topic' : 'topics'}</small>
                </span>
                <Bubbles value={t.done} total={s.count} />
                <Icon name="next" />
              </button>
              {isOpen && <Topics bank={bank} section={s} />}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Topics({ bank, section }) {
  const [text, setText] = useState('')
  const [limit, setLimit] = useState(40)
  const term = text.trim().toLowerCase()
  const list = section.topics
    .map((t, i) => ({ ...t, i }))
    .filter((t) => !term || `${t.name} ${t.nameTe || ''}`.toLowerCase().includes(term))
  const base = `/paper/${bank.id}/practice?s=${section.id}`
  return (
    <div className="topic-box">
      <div className="row">
        <Link className="btn small" to={base}>Practise all {num(section.count)}</Link>
        <Link className="btn small ghost" to={`/paper/${bank.id}/new-test?s=${section.id}`}>Test this part</Link>
        {section.topics.length > 12 && (
          <label className="search small">
            <Icon name="search" />
            <span className="sr">Find a topic in {section.name}</span>
            <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Find a topic" />
          </label>
        )}
      </div>
      <ul className="topics">
        {list.slice(0, limit).map((t) => (
          <li key={t.i}>
            <Link to={`${base}&t=${t.i}`}>
              <span><b>{t.name}</b>{t.nameTe && <small lang="te">{t.nameTe}</small>}</span>
              <span className="n">{t.count}</span>
            </Link>
          </li>
        ))}
      </ul>
      {!list.length && <p className="muted">No topic found. Try a different word.</p>}
      {list.length > limit && (
        <button className="btn small ghost" onClick={() => setLimit(Infinity)}>Show all {num(list.length)} topics</button>
      )}
    </div>
  )
}

function Mocks({ bank }) {
  const navigate = useNavigate()
  const active = useStore((s) => s.active)
  const tests = useStore((s) => s.tests)
  const [pending, setPending] = useState(null)
  const [failed, setFailed] = useState(false)

  const begin = async (s) => {
    setPending(null)
    setFailed(false)
    try {
      await startTest({
        bank, sectionIds: [s.id], minutes: bank.mock.minutes, negative: bank.mock.negative, title: `${bank.title}: ${s.name}`, mock: s.id,
      })
      navigate('/test')
    } catch {
      setFailed(true)
    }
  }

  return (
    <section>
      <h2 className="h-sec">{bank.sectionLabel}</h2>
      {failed && <p className="no" role="alert">The test did not load. Check your internet connection and try again.</p>}
      <ul className="cards">
        {bank.sections.map((s) => {
          const best = tests
            .filter((x) => x.mock === s.id && x.bank === bank.id)
            .reduce((m, x) => Math.max(m, x.right), -1)
          const isActive = active?.bank === bank.id && active.mock === s.id
          return (
            <li key={s.id}>
              <div className="card">
                <span className="card-tag">{s.count} questions · {bank.mock.minutes} minutes</span>
                <h3>{s.name}</h3>
                <p>{s.subtitle}</p>
                {best >= 0 && <p><b>Best score: {best} / {s.count}</b></p>}
                <span className="row">
                  <button className="btn small"
                    onClick={() => (isActive ? navigate('/test') : active ? setPending(s) : begin(s))}>
                    {isActive ? 'Resume test' : best >= 0 ? 'Take again' : 'Start test'}
                  </button>
                  <Link className="btn small ghost" to={`/paper/${bank.id}/practice?s=${s.id}`}>Practise</Link>
                </span>
              </div>
            </li>
          )
        })}
      </ul>
      {pending && (
        <Confirm title="Start a new test?" yes="Start new test" danger onNo={() => setPending(null)} onYes={() => begin(pending)}>
          “{active?.title}” is still open. Starting a new test deletes its answers.
        </Confirm>
      )}
    </section>
  )
}
