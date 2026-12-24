import { useEffect, useState } from 'react'
import banks from '../manifest.json'

export { banks }
export const totalQuestions = banks.reduce((n, b) => n + b.count, 0)
export const findBank = (id) => banks.find((b) => b.id === id)
export const findSection = (bank, id) => bank?.sections.find((s) => s.id === id)
/** Name of a question's part in a mock test, or of its section in other papers. */
export const partName = (bank, q) =>
  bank.mock ? `${bank.mock.partLabel || 'Part'} ${q.k}: ${bank.mock.parts[q.k]}` : findSection(bank, q.s).name
export const plural = (n, word) => `${num(n)} ${word}${n === 1 ? '' : 's'}`
export const num = (n) => n.toLocaleString('en-IN')

const cache = new Map()

export function loadSection(bankId, sectionId) {
  const key = `${bankId}/${sectionId}`
  if (!cache.has(key)) {
    const job = fetch(`${import.meta.env.BASE_URL}data/${key}.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json()
      })
      .then((list) => list.map((q) => ({ ...q, s: sectionId })))
    job.catch(() => cache.delete(key)) // allow a retry
    cache.set(key, job)
  }
  return cache.get(key)
}

export const loadSections = (bankId, ids) =>
  Promise.all(ids.map((id) => loadSection(bankId, id))).then((lists) => lists.flat())

/** Loads one or more sections. Returns { questions, error, retry }. */
export function useQuestions(bankId, sectionIds) {
  const key = sectionIds.join(',')
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState({})
  const want = `${bankId}|${key}|${attempt}`
  useEffect(() => {
    let live = true
    loadSections(bankId, key ? key.split(',') : []).then(
      (questions) => live && setResult({ want, questions }),
      (error) => live && setResult({ want, error }),
    )
    return () => {
      live = false
    }
  }, [bankId, key, want])
  const fresh = result.want === want
  return {
    questions: fresh ? result.questions : undefined,
    error: fresh ? result.error : undefined,
    retry: () => setAttempt((n) => n + 1),
  }
}
