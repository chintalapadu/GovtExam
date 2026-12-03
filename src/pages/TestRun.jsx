import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Confirm, Empty, LangSwitch, LoadError, Loading } from '../components/Bits.jsx'
import Icon from '../components/Icon.jsx'
import Question from '../components/Question.jsx'
import { findBank, findSection, useQuestions } from '../lib/content.js'
import { clock, submitTest } from '../lib/tests.js'
import { getState, setActive, useStore } from '../lib/store.js'

const patch = (p) => {
  const t = getState().active
  if (t) setActive({ ...t, ...p })
}

export default function TestRun() {
  const active = useStore((s) => s.active)
  const leaving = useRef(false)
  if (!active) {
    if (leaving.current) return null // on the way to the result page
    return <Empty title="No test is open" action={<Link className="btn" to="/">Pick a paper</Link>}>Open a paper to start one.</Empty>
  }
  return <Runner key={active.id} t={active} leaving={leaving} />
}

function Runner({ t, leaving }) {
  const navigate = useNavigate()
  const bank = findBank(t.bank)
  const ids = [...new Set(t.items.map((x) => x[0]))]
  const { questions, error, retry } = useQuestions(t.bank, ids)
  const lang = useStore((s) => s.prefs.lang)
  const [left, setLeft] = useState(t.left)
  const [ask, setAsk] = useState(null)
  const [sheet, setSheet] = useState(false)
  const [failed, setFailed] = useState(false)
  const leftRef = useRef(t.left)
  const busy = useRef(false)
  // A content update can remove questions that an older test still lists.
  const outdated = !!questions && t.items.some(([s, i]) => !questions.some((q) => q.s === s && q.i === i))
  const ready = !!questions && !outdated

  const submit = useCallback(async () => {
    if (busy.current) return
    busy.current = true
    patch({ left: leftRef.current })
    try {
      leaving.current = true
      const id = await submitTest()
      navigate(`/result/${id}`, { replace: true })
    } catch {
      leaving.current = false
      busy.current = false
      setFailed(true)
    }
  }, [navigate, leaving])

  // The clock runs only while the test is on screen and not paused.
  useEffect(() => {
    if (!ready || t.paused) return
    let before = Date.now()
    let sinceSave = 0
    const save = () => {
      if (getState().active?.id === t.id) patch({ left: leftRef.current })
    }
    const timer = setInterval(() => {
      const now = Date.now()
      const gone = (now - before) / 1000
      before = now
      leftRef.current = Math.max(0, leftRef.current - gone)
      setLeft(leftRef.current)
      sinceSave += gone
      if (leftRef.current === 0) {
        clearInterval(timer)
        submit()
      } else if (sinceSave > 5) {
        sinceSave = 0
        save()
      }
    }, 500)
    window.addEventListener('pagehide', save)
    return () => {
      clearInterval(timer)
      window.removeEventListener('pagehide', save)
      save()
    }
  }, [ready, t.paused, t.id, submit])

  const go = useCallback((n) => {
    const now = getState().active
    if (!now || n < 0 || n >= now.items.length) return
    patch({ at: n, seen: { ...now.seen, [n]: 1 } })
    setSheet(false)
    window.scrollTo(0, 0)
  }, [])

  const choose = useCallback((n, i) => {
    const answers = { ...getState().active.answers }
    if (answers[n] === i) delete answers[n]
    else answers[n] = i
    patch({ answers })
  }, [])

  useEffect(() => {
    if (!ready || t.paused || ask) return
    const onKey = (e) => {
      if (e.target.closest?.('input, select, textarea') || e.ctrlKey || e.metaKey || e.altKey) return
      const i = ['1', '2', '3', '4'].indexOf(e.key)
      const j = ['a', 'b', 'c', 'd'].indexOf(e.key.toLowerCase())
      if (i >= 0 || j >= 0) choose(t.at, Math.max(i, j))
      else if (e.key === 'ArrowRight') go(t.at + 1)
      else if (e.key === 'ArrowLeft') go(t.at - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ready, t.paused, t.at, ask, choose, go])

  if (error) return <LoadError retry={retry} />
  if (outdated) {
    return (
      <Empty title="This test is out of date"
        action={<button className="btn" onClick={() => { leaving.current = true; navigate(`/paper/${bank.id}`, { replace: true }); setActive(null) }}>Delete it and start again</button>}>
        Some of its questions have since been replaced.
      </Empty>
    )
  }
  if (!ready) return <Loading />

  const [secId, qId] = t.items[t.at]
  const q = questions.find((x) => x.s === secId && x.i === qId)
  const answered = Object.keys(t.answers).length
  const blank = t.items.length - answered
  const meta = bank.mock ? `${bank.mock.partLabel || 'Part'} ${q.k}: ${bank.mock.parts[q.k]}` : findSection(bank, secId).topics[q.t].name
  const mark = () => {
    const marked = { ...t.marked }
    if (marked[t.at]) delete marked[t.at]
    else marked[t.at] = 1
    patch({ marked })
  }

  return (
    <div className="runner">
      <div className="run-bar">
        <div className="run-title"><b>{t.title}</b><small>{answered} of {t.items.length} answered</small></div>
        <button className={`timer${left < 60 ? ' low' : ''}`} onClick={() => patch({ paused: !t.paused, left: leftRef.current })}
          aria-label={t.paused ? 'Resume the clock' : 'Pause the clock'}>
          <Icon name={t.paused ? 'play' : 'pause'} /> {clock(left)}
        </button>
        <button className="btn small" onClick={() => setAsk('submit')}>Submit</button>
        <span className="run-line" style={{ width: `${(answered / t.items.length) * 100}%` }} />
      </div>
      {failed && <p className="no" role="alert">The test could not be submitted. Check your internet connection and press Submit again.</p>}

      {t.paused ? (
        <Empty title="Test paused" action={<button className="btn" onClick={() => patch({ paused: false })}>Resume</button>}>
          The question is hidden until you resume. Your answers are kept.
        </Empty>
      ) : (
        <div className="run-grid">
          <div>
            {bank.bilingual && <LangSwitch />}
            <Question q={q} label={`Q${t.at + 1}`} meta={meta} lang={lang} chosen={t.answers[t.at]} onChoose={(i) => choose(t.at, i)} />
            <div className="run-nav">
              <button className="btn ghost" disabled={t.at === 0} onClick={() => go(t.at - 1)}>Previous</button>
              <button className={`btn ghost${t.marked[t.at] ? ' marked' : ''}`} aria-pressed={!!t.marked[t.at]} onClick={mark}>
                {t.marked[t.at] ? 'Marked' : 'Mark for later'}
              </button>
              {t.at < t.items.length - 1
                ? <button className="btn" onClick={() => go(t.at + 1)}>Next</button>
                : <button className="btn" onClick={() => setAsk('submit')}>Submit</button>}
            </div>
            <button className="btn ghost sheet-toggle" aria-expanded={sheet} onClick={() => setSheet(!sheet)}>
              {sheet ? 'Hide answer sheet' : 'Show answer sheet'}
            </button>
          </div>
          <aside className={`sheet${sheet ? ' open' : ''}`} aria-label="Answer sheet">
            <h2>Answer sheet</h2>
            <div className="sheet-grid">
              {t.items.map((_, n) => {
                const a = t.answers[n] !== undefined
                return (
                  <button key={n} onClick={() => go(n)} aria-current={n === t.at}
                    className={`${a ? 'done' : t.seen[n] ? 'seen' : ''}${t.marked[n] ? ' mark' : ''}`}
                    aria-label={`Question ${n + 1}, ${a ? 'answered' : 'not answered'}${t.marked[n] ? ', marked' : ''}`}>
                    {n + 1}
                  </button>
                )
              })}
            </div>
            <ul className="legend">
              <li><i className="done" />Answered</li>
              <li><i className="seen" />Skipped</li>
              <li><i className="mark" />Marked</li>
            </ul>
            <button className="link danger" onClick={() => setAsk('quit')}>Delete this test</button>
          </aside>
        </div>
      )}

      {ask === 'submit' && (
        <Confirm title="Submit the test?" yes="Submit" onNo={() => setAsk(null)} onYes={() => { setAsk(null); submit() }}>
          {blank ? `${blank} of ${t.items.length} questions have no answer.` : `All ${t.items.length} questions are answered.`} You cannot change answers after this.
        </Confirm>
      )}
      {ask === 'quit' && (
        <Confirm title="Delete this test?" yes="Delete test" danger onNo={() => setAsk(null)}
          onYes={() => { leaving.current = true; navigate(`/paper/${bank.id}`, { replace: true }); setActive(null) }}>
          Your answers in this test will be lost.
        </Confirm>
      )}
    </div>
  )
}
