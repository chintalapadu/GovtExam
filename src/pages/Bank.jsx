import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Crumb, NoPaper, RowLink, RowText, Search } from '../components/Bits.jsx'
import Icon from '../components/Icon.jsx'
import useStartTest from '../components/useStartTest.jsx'
import { findBank, LEVELS, levelCounts, num, plural } from '../lib/content.js'
import { penalty } from '../lib/tests.js'
import { bankTally, countSaved, percent, tally, useStore } from '../lib/store.js'

export default function Bank() {
  const { bankId } = useParams()
  const bank = findBank(bankId)
  if (!bank) return <NoPaper />
  return bank.mock ? <MockPaper key={bankId} bank={bank} /> : <TopicPaper key={bankId} bank={bank} />
}

function Head({ bank, children }) {
  const t = bankTally(useStore((s) => s.answers[bank.id]))
  const savedCount = countSaved(useStore((s) => s.saved[bank.id]))
  const base = `/paper/${bank.id}/practice`
  // Once some are answered, "Practise" goes on with the new ones.
  const practise = t.done && t.done < bank.count ? `${base}?mode=new` : base
  return (
    <>
      <Crumb to="/">Papers</Crumb>
      <div>
        <h1>{bank.title}</h1>
        <p className="lead">{bank.blurb}</p>
        <p className="facts">
          {bank.tag} · {plural(bank.count, 'question')}
          {bank.bilingual && ' · English and Telugu'}
          {t.done > 0 && <b> · {num(t.done)} done, {percent(t.right, t.done)} correct</b>}
        </p>
      </div>
      <div className="actions">
        {children(practise)}
        {t.wrong > 0 && <Link className="link" to={`${base}?mode=wrong`}>Redo {plural(t.wrong, 'mistake')}</Link>}
        {savedCount > 0 && <Link className="link" to={`${base}?mode=saved`}>{num(savedCount)} saved</Link>}
      </div>
    </>
  )
}

function TopicPaper({ bank }) {
  const answers = useStore((s) => s.answers[bank.id])
  const [open, setOpen] = useState(bank.sections.length === 1 ? bank.sections[0].id : null)
  const [text, setText] = useState('')
  const term = text.trim().toLowerCase()
  const has = (x) => `${x.name} ${x.nameTe || ''}`.toLowerCase().includes(term)
  // A section is also found by the name of one of its topics.
  const list = bank.sections.flatMap((s) => {
    const byName = has(s)
    const hits = term && !byName ? s.topics.filter(has).length : 0
    return byName || hits ? [{ s, hits }] : []
  })
  return (
    <>
      <Head bank={bank}>
        {(practise) => (
          <>
            <Link className="btn" to={practise}>Practise</Link>
            <Link className="btn ghost" to={`/paper/${bank.id}/new-test`}>{bank.exam ? 'Make a test' : 'Timed test'}</Link>
          </>
        )}
      </Head>
      {bank.exam && <Exam bank={bank} />}
      <section>
        <h2 className="h-sec">{bank.sectionLabel}</h2>
        {bank.sections.length > 8 && <Search label={`Find in ${bank.sections.length} ${bank.sectionLabel.toLowerCase()}`} value={text} onChange={setText} />}
        {!list.length && <p className="muted note" role="status">Nothing found. Try a different word.</p>}
        <ul className="rows">
          {list.map(({ s, hits }) => {
            const isOpen = open === s.id
            return (
              <li key={s.id} className={isOpen ? 'open' : ''}>
                <button className="line" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : s.id)}>
                  <RowText title={s.name} te={s.nameTe} sub={hits > 0 && `${plural(hits, 'topic')} found`}
                    done={tally(answers?.[s.id]).done} total={s.count} />
                  <span className="n">{num(s.count)}</span>
                  <Icon name="next" />
                </button>
                {isOpen && <Topics key={hits ? term : ''} bank={bank} section={s} find={hits ? text : ''} />}
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}

/** About the exam, its ready-made tests, and practice by level. */
function Exam({ bank }) {
  const { overall, pattern, tests } = bank.exam
  const run = useReadyTest(bank, 'exam')
  const counts = levelCounts(bank)
  return (
    <>
      <p className="about"><b>About this exam</b> {pattern} <span className="about-level">Level: {overall}.</span></p>
      <section>
        <h2 className="h-sec">Like the real exam</h2>
        {run.notice}
        <ul className="rows">
          {tests.map((t) => {
            const { best, verb } = run.of(t.name)
            const count = Math.min(t.count, bank.count)
            return (
              <li key={t.name} className="mock">
                <RowText title={t.name} sub={`${count} questions · ${t.minutes} minutes · ${penalty(t.negative)}`} />
                <span className="mock-go">
                  {best >= 0 && <span className="n">Best {best}/{count}</span>}
                  <button className="btn small ghost" disabled={run.busy} aria-label={`${verb} ${t.name}`}
                    onClick={() => run.go(t.name, { sectionIds: bank.sections.map((s) => s.id), count, minutes: t.minutes, negative: t.negative, mix: t.mix })}>
                    {verb}
                  </button>
                </span>
              </li>
            )
          })}
        </ul>
      </section>
      <section>
        <h2 className="h-sec">Practise by level</h2>
        <div className="levels">
          {LEVELS.map((name, i) => counts[i] > 0 && (
            <Link key={name} className="btn ghost" to={`/paper/${bank.id}/practice?level=${i + 1}`}>{name} <span className="n">{num(counts[i])}</span></Link>
          ))}
        </div>
      </section>
    </>
  )
}

/** Tests with a fixed name: mock tests (kind 'mock') and exam-style tests (kind 'exam'). */
function useReadyTest(bank, kind) {
  const navigate = useNavigate()
  const active = useStore((s) => s.active)
  const tests = useStore((s) => s.tests)
  const { start, busy, notice } = useStartTest()
  const of = (key) => {
    const isOpen = active?.bank === bank.id && active[kind] === key
    const best = tests.filter((x) => x[kind] === key && x.bank === bank.id).reduce((m, x) => Math.max(m, x.right), -1)
    return { isOpen, best, verb: isOpen ? 'Resume' : best >= 0 ? 'Retake' : 'Start' }
  }
  const go = (key, options, name = key) => (of(key).isOpen
    ? navigate('/test')
    : start({ bank, title: `${bank.title}: ${name}`, [kind]: key, ...options }))
  return { of, go, busy, notice }
}

function Topics({ bank, section, find }) {
  const [text, setText] = useState(find)
  const [limit, setLimit] = useState(40)
  const term = text.trim().toLowerCase()
  const list = section.topics
    .map((t, i) => ({ ...t, i }))
    .filter((t) => `${t.name} ${t.nameTe || ''}`.toLowerCase().includes(term))
  const base = `/paper/${bank.id}/practice?s=${section.id}`
  return (
    <div className="topic-box">
      <div className="actions">
        <Link className="btn small" to={base}>Practise all</Link>
        <Link className="btn small ghost" to={`/paper/${bank.id}/new-test?s=${section.id}`}>Timed test</Link>
      </div>
      {section.topics.length > 12 && <Search label={`Find in ${section.topics.length} topics`} value={text} onChange={setText} />}
      <ul className="topics">
        {list.slice(0, limit).map((t) => (
          <li key={t.i}><RowLink to={`${base}&t=${t.i}`} title={t.name} te={t.nameTe} end={num(t.count)} /></li>
        ))}
      </ul>
      {!list.length && <p className="muted">No topic found. Try a different word.</p>}
      {list.length > limit && (
        <button className="btn small ghost" onClick={() => setLimit(Infinity)}>Show all {num(list.length)} topics</button>
      )}
    </div>
  )
}

function MockPaper({ bank }) {
  const { minutes, negative = 0 } = bank.mock
  const { of, go, busy, notice } = useReadyTest(bank, 'mock')
  const rows = bank.sections.map((s) => ({ s, ...of(s.id) }))
  const run = ({ s }) => go(s.id, { sectionIds: [s.id], minutes, negative }, s.name)
  // The one main button: the open test, else the first one not taken, else the first.
  const next = rows.find((r) => r.isOpen) || rows.find((r) => r.best < 0) || rows[0]

  return (
    <>
      <Head bank={bank}>
        {(practise) => (
          <>
            <button className="btn" disabled={busy} onClick={() => run(next)}>{next.verb} {next.s.name}</button>
            <Link className="btn ghost" to={practise}>Practise</Link>
          </>
        )}
      </Head>
      {notice}
      <section>
        <div className="sec-head">
          <h2 className="h-sec">{bank.sectionLabel}</h2>
          <p className="facts">
            {bank.sections[0].count} questions · {minutes} minutes{negative > 0 && ` · ${penalty(negative)}`}
          </p>
        </div>
        <ul className="rows">
          {rows.map((r) => (
            <li key={r.s.id} className="mock">
              <RowText title={r.s.name} sub={r.s.subtitle} />
              {r.best >= 0 && <span className="n">Best {r.best}/{r.s.count}</span>}
              <span className="mock-go">
                <Link className="link" to={`/paper/${bank.id}/practice?s=${r.s.id}`} aria-label={`Practise ${r.s.name}`}>Practise</Link>
                <button className="btn small ghost" disabled={busy} aria-label={`${r.verb} ${r.s.name}`} onClick={() => run(r)}>{r.verb}</button>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
