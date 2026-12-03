import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bubbles, Confirm } from '../components/Bits.jsx'
import { banks, num } from '../lib/content.js'
import { points } from '../lib/tests.js'
import { bankTally, dayKey, resetAll, streak, useStore } from '../lib/store.js'

export default function Progress() {
  const answers = useStore((s) => s.answers)
  const days = useStore((s) => s.days)
  const tests = useStore((s) => s.tests)
  const [ask, setAsk] = useState(false)
  const rows = banks.map((b) => ({ b, t: bankTally(answers[b.id]) }))
  const done = rows.reduce((n, r) => n + r.t.done, 0)
  const right = rows.reduce((n, r) => n + r.t.right, 0)
  return (
    <>
      <h1>Your progress</h1>
      <div className="stats">
        <div><b>{num(done)}</b><span>answered</span></div>
        <div><b>{done ? `${Math.round((right / done) * 100)}%` : '–'}</b><span>correct</span></div>
        <div><b>{num(days[dayKey()] || 0)}</b><span>today</span></div>
        <div><b>{streak(days)}</b><span>days in a row</span></div>
      </div>
      <section>
        <h2 className="h-sec">By paper</h2>
        <ul className="sections">
          {rows.map(({ b, t }) => (
            <li key={b.id}>
              <Link className="sec-btn" to={`/paper/${b.id}`}>
                <span className="sec-name">
                  <b>{b.title}</b>
                  <small>{num(t.done)} of {num(b.count)} answered{t.done > 0 && `, ${Math.round((t.right / t.done) * 100)}% correct`}</small>
                </span>
                <Bubbles value={t.done} total={b.count} />
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="h-sec">Tests</h2>
        {tests.length ? (
          <ul className="topics one">
            {tests.map((t) => (
              <li key={t.id}>
                <Link to={`/result/${t.id}`}>
                  <span>
                    <b>{t.title}</b>
                    <small>{new Date(t.when).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</small>
                  </span>
                  <span className="n">{points(t.score)} / {t.items.length}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="muted">Finished tests will be listed here.</p>}
      </section>
      <p className="reset"><button className="link danger" onClick={() => setAsk(true)}>Delete all my progress</button></p>
      {ask && (
        <Confirm title="Delete all progress?" yes="Delete everything" danger onNo={() => setAsk(false)} onYes={() => { resetAll(); setAsk(false) }}>
          This removes your answers, saved questions and test results from this device. It cannot be undone.
        </Confirm>
      )}
    </>
  )
}
