import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Choice, Crumb, Empty, NoPaper } from '../components/Bits.jsx'
import useStartTest from '../components/useStartTest.jsx'
import { findBank, findSection, LEVELS, levelCounts, num, plural } from '../lib/content.js'

const PACES = [[30, '30 sec'], [45, '45 sec'], [60, '1 min'], [72, '72 sec']]
const PENALTIES = [[0, 'None'], [0.25, '¼'], [1 / 3, '⅓'], [0.5, '½']]

export default function TestSetup() {
  const { bankId } = useParams()
  const [params] = useSearchParams()
  const bank = findBank(bankId)
  const [sec, setSec] = useState(params.get('s') || '')
  const [pickedLevel, setLevel] = useState(+params.get('level') || 0)
  const [count, setCount] = useState(25)
  const [pace, setPace] = useState(45)
  const [negative, setNegative] = useState(0)
  const { start, busy, notice } = useStartTest()
  if (!bank) return <NoPaper />
  if (bank.mock) {
    return (
      <Empty title="Choose a mock test" action={<Link className="btn" to={`/paper/${bank.id}`}>See mock tests</Link>}>
        The mock tests of this paper have a fixed length and time.
      </Empty>
    )
  }

  const section = findSection(bank, sec)
  const counts = levelCounts(bank, section)
  const level = counts?.[pickedLevel - 1] ? pickedLevel : 0 // 0 is all levels
  const available = level ? counts[level - 1] : section ? section.count : bank.count
  const n = Math.min(count, available)
  const minutes = Math.max(1, Math.round((n * pace) / 60))
  const sizes = [10, 25, 50, 100, 150].filter((x) => x < available).map((x) => [x, x])
  if (available <= 150) sizes.push([available, `All ${available}`])

  return (
    <>
      <Crumb to={`/paper/${bank.id}`}>{bank.title}</Crumb>
      <h1 className="h-small">Timed test</h1>
      <div className="panel form">
        {bank.sections.length > 1 && (
          <label className="field"><span>Questions from</span>
            <select value={section?.id || ''} onChange={(e) => setSec(e.target.value)}>
              <option value="">Whole paper ({num(bank.count)})</option>
              {bank.sections.map((s) => <option key={s.id} value={s.id}>{s.name} ({num(s.count)})</option>)}
            </select>
          </label>
        )}
        {counts && (
          <Choice label="Level" value={level} onPick={setLevel}
            options={[[0, 'All'], ...LEVELS.map((name, i) => [i + 1, name]).filter(([i]) => counts[i - 1])]} />
        )}
        <Choice label="Questions" options={sizes} value={n} onPick={setCount} />
        <Choice label="Time per question" options={PACES} value={pace} onPick={setPace} />
        <Choice label="Marks lost for a wrong answer" options={PENALTIES} value={negative} onPick={setNegative} />
        <p className="muted">
          <b>{plural(n, 'question')} in {plural(minutes, 'minute')}.</b> 1 mark for each right answer. New questions come first. You see the answers after you submit.
        </p>
        {notice}
        <button className="btn" disabled={busy}
          onClick={() => start({
            bank, sectionIds: section ? [section.id] : bank.sections.map((s) => s.id),
            count: n, minutes, negative, level,
            title: `${bank.title}: ${section ? section.name : 'mixed test'}${level ? `, ${LEVELS[level - 1].toLowerCase()}` : ''}`,
          })}>
          {busy ? 'Preparing…' : 'Start test'}
        </button>
      </div>
    </>
  )
}
