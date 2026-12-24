import { useDeferredValue, useMemo, useState } from 'react'
import { RowLink, Search } from '../components/Bits.jsx'
import { banks, num, plural, totalQuestions } from '../lib/content.js'
import { groupPapers } from '../lib/groups.js'
import { bankTally, dayKey, streak, useStore } from '../lib/store.js'

const groups = groupPapers(banks)

// Everything the search looks through: papers, their sections and their topics.
const entry = (to, title, sub, count, te = '') => ({ to, title, sub, count, hay: `${title} ${te}`.toLowerCase() })
const index = [
  ...groups.flatMap((g) => g.papers.map(({ bank: b, line }) => entry(`/paper/${b.id}`, b.title, line ? `Paper · ${line}` : 'Paper', b.count))),
  ...banks.filter((b) => !b.mock).flatMap((b) => b.sections.flatMap((s) => {
    const to = `/paper/${b.id}/practice?s=${s.id}`
    return [
      ...(b.sections.length > 1 ? [entry(to, s.name, b.title, s.count, s.nameTe)] : []),
      ...s.topics.map((t, i) => entry(`${to}&t=${i}`, t.name, `${b.title} · ${s.name}`, t.count, t.nameTe)),
    ]
  })),
]

export default function Home() {
  const days = useStore((s) => s.days)
  const [text, setText] = useState('')
  const term = useDeferredValue(text).trim().toLowerCase()
  const found = useMemo(() => (term.length < 2 ? null : index.filter((t) => t.hay.includes(term))), [term])
  const today = days[dayKey()] || 0
  const run = streak(days)

  return (
    <>
      <div>
        <h1>Choose a paper</h1>
        <p className="lead">
          {run > 0
            ? `${today ? `${num(today)} answered today · ` : ''}${plural(run, 'day')} in a row`
            : `${num(totalQuestions)} questions in ${plural(banks.length, 'paper')}`}
        </p>
      </div>
      <Search label="Find a topic" value={text} onChange={setText} placeholder="Find a topic, such as Gupta" />
      {found ? <Found list={found} /> : <Papers />}
    </>
  )
}

function Found({ list }) {
  return (
    <section>
      <h2 className="h-sec" role="status">{list.length ? `${num(list.length)} found` : 'Nothing found'}</h2>
      {list.length ? (
        <ul className="rows">
          {list.slice(0, 60).map((t) => <li key={t.to}><RowLink to={t.to} title={t.title} sub={t.sub} end={num(t.count)} /></li>)}
        </ul>
      ) : <p className="muted">Try a shorter or different word.</p>}
      {list.length > 60 && <p className="muted note">Showing the first 60. Type more letters to narrow the list.</p>}
    </section>
  )
}

function Papers() {
  const answers = useStore((s) => s.answers)
  const last = useStore((s) => s.last)
  const active = useStore((s) => s.active)
  return (
    <>
      {(active || last) && (
        <section>
          <h2 className="h-sec">Continue</h2>
          <ul className="rows continue">
            {active && <li><RowLink to="/test" title={active.title} sub="Test still open" end="Resume" /></li>}
            {last && <li><RowLink to={last.path} title={last.bank} sub={last.label} /></li>}
          </ul>
        </section>
      )}
      {groups.map(({ title, papers }) => (
        <section key={title}>
          <h2 className="h-sec">{title}</h2>
          <ul className="rows">
            {papers.map(({ bank, line, level }) => (
              <li key={bank.id}>
                <RowLink to={`/paper/${bank.id}`} title={bank.title} sub={[line, level].filter(Boolean).join(' · ')} end={num(bank.count)}
                  done={bankTally(answers[bank.id]).done} total={bank.count} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}
