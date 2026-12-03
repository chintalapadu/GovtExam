import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Confirm, Crumb, Empty } from '../components/Bits.jsx'
import { findBank, num } from '../lib/content.js'
import { startTest } from '../lib/tests.js'
import { useStore } from '../lib/store.js'

function Pick({ label, options, value, onPick }) {
  return (
    <fieldset className="pick">
      <legend>{label}</legend>
      {options.map(([v, text]) => (
        <label key={v} className={value === v ? 'on' : ''}>
          <input type="radio" name={label} checked={value === v} onChange={() => onPick(v)} />{text}
        </label>
      ))}
    </fieldset>
  )
}

export default function TestSetup() {
  const { bankId } = useParams()
  const [params] = useSearchParams()
  const bank = findBank(bankId)
  const active = useStore((s) => s.active)
  const navigate = useNavigate()
  const [sec, setSec] = useState(params.get('s') || '')
  const [count, setCount] = useState(25)
  const [pace, setPace] = useState(45)
  const [negative, setNegative] = useState(0)
  const [ask, setAsk] = useState(false)
  const [state, setState] = useState('idle')
  if (!bank || bank.mock) {
    return <Empty title="Test not found" action={<Link className="btn" to={bank ? `/paper/${bank.id}` : '/'}>Go back</Link>} />
  }

  const section = bank.sections.find((s) => s.id === sec)
  const n = Math.min(count, section ? section.count : bank.count)
  const minutes = Math.max(1, Math.round((n * pace) / 60))

  const begin = async () => {
    setAsk(false)
    setState('busy')
    try {
      await startTest({
        bank, sectionIds: section ? [section.id] : bank.sections.map((s) => s.id),
        count: n, minutes, negative, title: `${bank.title}: ${section ? section.name : 'mixed test'}`,
      })
      navigate('/test')
    } catch {
      setState('error')
    }
  }

  return (
    <>
      <Crumb to={`/paper/${bank.id}`}>{bank.title}</Crumb>
      <h1>Set up a timed test</h1>
      <div className="panel form">
        {bank.sections.length > 1 && (
          <label className="field"><span>Questions from</span>
            <select value={section?.id || ''} onChange={(e) => setSec(e.target.value)}>
              <option value="">All of {bank.title} ({num(bank.count)})</option>
              {bank.sections.map((s) => <option key={s.id} value={s.id}>{s.name} ({num(s.count)})</option>)}
            </select>
          </label>
        )}
        <Pick label="Number of questions" options={[10, 25, 50, 100, 150].map((x) => [x, x])} value={count} onPick={setCount} />
        <Pick label="Time per question" options={[[30, '30 sec'], [45, '45 sec'], [60, '1 min'], [72, '72 sec']]} value={pace} onPick={setPace} />
        <Pick label="Marks lost per wrong answer" options={[[0, 'None'], [0.25, '¼'], [1 / 3, '⅓'], [0.5, '½']]} value={negative} onPick={setNegative} />
        <p>
          <b>{n} questions in {minutes} {minutes === 1 ? 'minute' : 'minutes'}.</b> Each right answer is 1 mark. Answers show after you submit.
        </p>
        {state === 'error' && <p className="no" role="alert">The questions did not load. Check your internet connection and try again.</p>}
        <button className="btn big" disabled={state === 'busy'} onClick={() => (active ? setAsk(true) : begin())}>
          {state === 'busy' ? 'Preparing…' : 'Start test'}
        </button>
      </div>
      {ask && (
        <Confirm title="Start a new test?" yes="Start new test" danger onNo={() => setAsk(false)} onYes={begin}>
          “{active?.title}” is still open. Starting a new test deletes its answers.
        </Confirm>
      )}
    </>
  )
}
