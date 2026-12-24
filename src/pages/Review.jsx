import { Link } from 'react-router-dom'
import { Empty, RowLink } from '../components/Bits.jsx'
import { banks, num } from '../lib/content.js'
import { tally, useStore } from '../lib/store.js'

const copy = {
  wrong: {
    title: 'Mistakes', lead: 'A question leaves this list once you get it right.',
    empty: 'No mistakes yet', emptyText: 'Questions you get wrong will show here.', action: 'Redo all',
  },
  saved: {
    title: 'Saved', lead: 'Questions you marked with the bookmark.',
    empty: 'Nothing saved yet', emptyText: 'Tap the bookmark on any question to keep it here.', action: 'Open all',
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
    return <Empty title={c.empty} action={<Link className="btn" to="/">Choose a paper</Link>}>{c.emptyText}</Empty>
  }
  return (
    <>
      <div>
        <h1>{c.title}</h1>
        <p className="lead">{c.lead}</p>
      </div>
      {groups.map(({ b, sections, n }) => (
        <section key={b.id}>
          <div className="sec-head">
            <h2 className="h-sec">{b.title}</h2>
            <Link className="link" to={`/paper/${b.id}/practice?mode=${kind}`} aria-label={`${c.action}, ${b.title}`}>{c.action} ({num(n)})</Link>
          </div>
          <ul className="rows">
            {sections.map((s) => (
              <li key={s.id}><RowLink to={`/paper/${b.id}/practice?s=${s.id}&mode=${kind}`} title={s.name} end={num(s.n)} /></li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}
