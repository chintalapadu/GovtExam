import { Link } from 'react-router-dom'
import { Empty } from '../components/Bits.jsx'
import { banks, num } from '../lib/content.js'
import { tally, useStore } from '../lib/store.js'

const copy = {
  wrong: {
    title: 'Mistakes', lead: 'Answer these again. A question leaves the list once you get it right.',
    empty: 'No mistakes yet', emptyText: 'Questions you get wrong will be collected here.', action: 'Redo',
  },
  saved: {
    title: 'Saved questions', lead: 'Questions you marked with the bookmark.',
    empty: 'Nothing saved yet', emptyText: 'Tap the bookmark on any question to keep it here.', action: 'Open',
  },
}

export default function Review({ kind }) {
  const answers = useStore((s) => s.answers)
  const saved = useStore((s) => s.saved)
  const c = copy[kind]
  const count = (b, s) => (kind === 'wrong' ? tally(answers[b]?.[s]).wrong : Object.keys(saved[b]?.[s] || {}).length)
  const groups = banks
    .map((b) => {
      const sections = b.sections.map((s) => ({ ...s, n: count(b.id, s.id) })).filter((s) => s.n)
      return { b, sections, n: sections.reduce((x, s) => x + s.n, 0) }
    })
    .filter((g) => g.n)

  if (!groups.length) {
    return <Empty title={c.empty} action={<Link className="btn" to="/">Pick a paper</Link>}>{c.emptyText}</Empty>
  }
  return (
    <>
      <h1>{c.title}</h1>
      <p className="lead">{c.lead}</p>
      {groups.map(({ b, sections, n }) => (
        <section key={b.id} className="panel">
          <div className="page-head">
            <h2>{b.title}</h2>
            <Link className="btn small" to={`/paper/${b.id}/practice?mode=${kind}`}>{c.action} ({num(n)})</Link>
          </div>
          {sections.length > 1 && (
            <ul className="topics">
              {sections.map((s) => (
                <li key={s.id}>
                  <Link to={`/paper/${b.id}/practice?s=${s.id}&mode=${kind}`}>
                    <span><b>{s.name}</b></span><span className="n">{num(s.n)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </>
  )
}
