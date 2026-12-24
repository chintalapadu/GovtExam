import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Confirm, Empty, RowLink } from '../components/Bits.jsx'
import { banks, num } from '../lib/content.js'
import { points } from '../lib/tests.js'
import { bankTally, countSaved, dayKey, percent, resetAll, streak, useStore } from '../lib/store.js'

const date = (when) => new Date(when).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

export default function Progress() {
  const answers = useStore((s) => s.answers)
  const saved = useStore((s) => s.saved)
  const days = useStore((s) => s.days)
  const tests = useStore((s) => s.tests)
  const [ask, setAsk] = useState(false)
  const rows = banks.map((b) => ({ b, t: bankTally(answers[b.id]) })).filter((r) => r.t.done)
  const done = rows.reduce((n, r) => n + r.t.done, 0)
  const right = rows.reduce((n, r) => n + r.t.right, 0)
  const today = days[dayKey()]
  const run = streak(days)
  const stats = [
    done > 0 && [num(done), 'answered'],
    done > 0 && [percent(right, done), 'correct'],
    today > 0 && [num(today), 'today'],
    run > 0 && [run, 'day streak'],
  ].filter(Boolean)

  if (!done && !tests.length && !banks.some((b) => countSaved(saved[b.id]))) {
    return (
      <Empty title="No progress yet" action={<Link className="btn" to="/">Choose a paper</Link>}>
        Your answers and test results will show here. They stay on this device.
      </Empty>
    )
  }
  return (
    <>
      <h1>Progress</h1>
      {stats.length > 0 && (
        <dl className="stats">{stats.map(([value, name]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
      )}
      {rows.length > 0 && (
        <section>
          <h2 className="h-sec">Papers</h2>
          <ul className="rows">
            {rows.map(({ b, t }) => (
              <li key={b.id}>
                <RowLink to={`/paper/${b.id}`} title={b.title} sub={`${percent(t.right, t.done)} correct`} done={t.done} total={b.count} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h2 className="h-sec">Tests</h2>
        {tests.length ? (
          <ul className="rows">
            {tests.map((t) => (
              <li key={t.id}>
                <RowLink to={`/result/${t.id}`} title={t.title} sub={date(t.when)} end={`${points(t.score)} / ${t.items.length}`} />
              </li>
            ))}
          </ul>
        ) : <p className="muted">Finished tests will show here.</p>}
      </section>
      <button className="link danger" onClick={() => setAsk(true)}>Delete all my progress</button>
      {ask && (
        <Confirm title="Delete all progress?" yes="Delete everything" danger onNo={() => setAsk(false)} onYes={() => { resetAll(); setAsk(false) }}>
          This removes your answers, saved questions and test results from this device. It cannot be undone.
        </Confirm>
      )}
    </>
  )
}
