import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Crumb, Empty, LangSwitch, LoadError, Loading, Switch } from '../components/Bits.jsx'
import Question from '../components/Question.jsx'
import { findBank, findSection, LEVELS, levelCounts, partName, useQuestions } from '../lib/content.js'
import { clock, points } from '../lib/tests.js'
import { percent, toggleSaved, useStore } from '../lib/store.js'

export default function Result() {
  const { testId } = useParams()
  const test = useStore((s) => s.tests.find((t) => t.id === testId))
  if (!test) {
    return (
      <Empty title="Result not found" action={<Link className="btn" to="/progress">See all results</Link>}>
        It may be older than your last 30 tests.
      </Empty>
    )
  }
  return <Inner key={test.id} test={test} />
}

/** [[name, { right, total }]] for each value of nameOf. */
function scores(rows, nameOf) {
  const groups = new Map()
  for (const r of rows) {
    const g = groups.get(nameOf(r.q)) || { right: 0, total: 0 }
    g.total++
    if (r.state === 'right') g.right++
    groups.set(nameOf(r.q), g)
  }
  return [...groups]
}

function Bars({ list }) {
  return (
    <ul className="bars">
      {list.map(([name, g]) => (
        <li key={name}>
          <span>{name}</span><b>{g.right} / {g.total}</b>
          <i><em style={{ width: `${(g.right / g.total) * 100}%` }} /></i>
        </li>
      ))}
    </ul>
  )
}

function Inner({ test }) {
  const bank = findBank(test.bank)
  const { questions, error, retry } = useQuestions(test.bank, [...new Set(test.items.map((x) => x[0]))])
  const lang = useStore((s) => s.prefs.lang)
  const saved = useStore((s) => s.saved[test.bank])
  const [show, setShow] = useState('all')
  const [limit, setLimit] = useState(25)
  const total = test.items.length

  let rows = []
  if (questions) {
    const byKey = new Map(questions.map((q) => [`${q.s}/${q.i}`, q]))
    rows = test.items.flatMap(([s, i], n) => {
      const q = byKey.get(`${s}/${i}`)
      const chosen = test.answers[n]
      if (!q) return [] // replaced since the test was taken
      return { n, q, chosen, state: chosen === undefined ? 'skipped' : chosen === q.a ? 'right' : 'wrong' }
    })
  }
  const byPart = scores(rows, (q) => partName(bank, q))
  const byLevel = levelCounts(bank) ? scores(rows, (q) => LEVELS[q.d - 1]).sort((a, b) => LEVELS.indexOf(a[0]) - LEVELS.indexOf(b[0])) : []
  const list = rows.filter((r) => show === 'all' || r.state === show)
  const tabs = [
    ['all', `All ${total}`], ['wrong', `Wrong ${test.wrong}`], ['skipped', `Skipped ${test.skipped}`], ['right', `Right ${test.right}`],
  ]

  return (
    <>
      <Crumb to={`/paper/${bank.id}`}>{bank.title}</Crumb>
      <section className="panel score">
        <div className="score-big"><b>{points(test.score)}</b><span>out of {total}</span></div>
        <div>
          <h1 className="h-small">{test.title}</h1>
          <p className="lead">
            {test.right} right, {test.wrong} wrong, {test.skipped} skipped. {test.score > 0 && `${percent(test.score, total)}. `}Time {clock(test.used)}.
            {test.negative > 0 && ` Wrong answers cost ${points(test.wrong * test.negative)} marks.`}
          </p>
          {byLevel.length > 0 && <Bars list={byLevel} />}
          {byPart.length > 6
            ? <details><summary>Score by {bank.mock ? 'part' : 'topic'}</summary><Bars list={byPart} /></details>
            : byPart.length > 1 && <Bars list={byPart} />}
          <div className="actions">
            {test.wrong > 0 && <Link className="btn" to={`/paper/${bank.id}/practice?mode=wrong`}>Redo mistakes</Link>}
            <Link className="btn ghost" to={bank.mock || test.exam ? `/paper/${bank.id}` : `/paper/${bank.id}/new-test`}>New test</Link>
          </div>
        </div>
      </section>
      <h2 className="h-sec">Check your answers</h2>
      <div className="toolbar">
        <Switch label="Show answers" options={tabs} value={show} onPick={(id) => { setShow(id); setLimit(25) }} />
        {bank.bilingual && <LangSwitch />}
      </div>
      {error ? <LoadError retry={retry} /> : !questions ? <Loading /> : (
        <>
          {rows.length < total && <p className="muted">{total - rows.length} questions from this test have since been replaced and are not shown.</p>}
          {!list.length && <p className="muted">No questions here.</p>}
          {list.slice(0, limit).map((r) => (
            <Question key={r.n} q={r.q} label={`Q${r.n + 1}`} lang={lang} chosen={r.chosen} reveal
              meta={`${r.state === 'skipped' ? 'Skipped · ' : ''}${findSection(bank, r.q.s).topics[r.q.t].name}`}
              saved={saved?.[r.q.s]?.[r.q.i]} onSave={() => toggleSaved(bank.id, r.q.s, r.q.i)} />
          ))}
          {list.length > limit && <button className="btn ghost" onClick={() => setLimit(limit + 25)}>Show more</button>}
        </>
      )}
    </>
  )
}
