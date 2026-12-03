import { useDeferredValue, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bubbles } from '../components/Bits.jsx'
import Icon from '../components/Icon.jsx'
import { banks, num, totalQuestions } from '../lib/content.js'
import { bankTally, dayKey, streak, useStore } from '../lib/store.js'

const topicIndex = banks.flatMap((b) =>
  b.mock ? [] : b.sections.flatMap((s) =>
    s.topics.map((t, i) => ({
      bank: b, section: s, topic: t, i, hay: `${t.name} ${t.nameTe || ''}`.toLowerCase(),
    })),
  ),
)

export default function Home() {
  const answers = useStore((s) => s.answers)
  const days = useStore((s) => s.days)
  const last = useStore((s) => s.last)
  const [text, setText] = useState('')
  const term = useDeferredValue(text).trim().toLowerCase()
  const found = useMemo(
    () => (term.length < 2 ? null : topicIndex.filter((t) => t.hay.includes(term))),
    [term],
  )
  const today = days[dayKey()] || 0
  const run = streak(days)

  return (
    <>
      <section className="hero">
        <div>
          <h1>Pick a paper. Start practising.</h1>
          <p className="lead">
            {num(totalQuestions)} questions in {banks.length} papers, with timed tests. Your answers stay on this device.
          </p>
        </div>
        {(today > 0 || run > 0) && (
          <dl className="today">
            <div><dt>Answered today</dt><dd>{num(today)}</dd></div>
            <div><dt>Days in a row</dt><dd>{run}</dd></div>
          </dl>
        )}
      </section>

      <label className="search">
        <Icon name="search" />
        <span className="sr">Find a topic</span>
        <input type="search" value={text} onChange={(e) => setText(e.target.value)}
          placeholder="Find a topic, such as Gupta or Monsoon" />
      </label>

      {found ? (
        <section>
          <h2 className="h-sec">
            {found.length ? `${num(found.length)} ${found.length === 1 ? 'topic' : 'topics'} found` : 'No topic found'}
          </h2>
          {!found.length && <p className="muted">Try a shorter or different word.</p>}
          <ul className="topics">
            {found.slice(0, 60).map(({ bank, section, topic, i }) => (
              <li key={`${bank.id}/${section.id}/${i}`}>
                <Link to={`/paper/${bank.id}/practice?s=${section.id}&t=${i}`}>
                  <span><b>{topic.name}</b><small>{bank.title} · {section.name}</small></span>
                  <span className="n">{topic.count}</span>
                </Link>
              </li>
            ))}
          </ul>
          {found.length > 60 && <p className="muted">Showing the first 60. Type more letters to narrow the list.</p>}
        </section>
      ) : (
        <>
          {last && (
            <Link className="continue" to={last.path}>
              <span><small>Continue where you stopped</small><b>{last.bank}</b>{last.label}</span>
              <Icon name="next" />
            </Link>
          )}
          <ul className="cards">
            {banks.map((b) => {
              const t = bankTally(answers[b.id])
              return (
                <li key={b.id}>
                  <Link className="card" to={`/paper/${b.id}`}>
                    <span className="card-tag">{b.tag}{b.bilingual && <em>English + తెలుగు</em>}</span>
                    <h2>{b.title}</h2>
                    <p>{b.blurb}</p>
                    <span className="card-foot">
                      <Bubbles value={t.done} total={b.count} />
                      <span>{t.done ? `${num(t.done)} of ${num(b.count)} done` : `${num(b.count)} questions`}</span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </>
  )
}
