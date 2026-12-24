import { useEffect, useLayoutEffect, useState } from 'react'
import banks from '../manifest.json'

export { banks }
export const totalQuestions = banks.reduce((n, b) => n + b.count, 0)
export const findBank = (id) => banks.find((b) => b.id === id)
export const findSection = (bank, id) => bank?.sections.find((s) => s.id === id)
// Question levels: q.d is 1, 2 or 3. Papers that mix levels have `levels`, the count of each, on every section.
export const LEVELS = ['Easy', 'Medium', 'Hard']
/** [easy, medium, hard] counts of a paper, or of one of its sections. Undefined when it does not mix levels. */
export function levelCounts(bank, section) {
  const counts = (section ? [section] : bank.sections).flatMap((s) => (s.levels ? [s.levels] : []))
  return counts.length ? [0, 1, 2].map((i) => counts.reduce((n, c) => n + c[i], 0)) : undefined
}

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

/**
 * One page of the questions that pass `keep`, in section order.
 * sizeOf(sectionId) gives how many pass when that is known without reading the section, else undefined.
 * Sections with a known size are read only when the page shows them, so a big paper opens quickly.
 */
export async function loadPage(bankId, ids, { sizeOf, keep, page, perPage }) {
  const read = new Map()
  const fetchAll = (list) => Promise.all(list.map(async (id) => read.set(id, (await loadSection(bankId, id)).filter(keep))))
  await fetchAll(ids.filter((id) => sizeOf(id) === undefined))
  for (;;) {
    const size = (id) => read.get(id)?.length ?? sizeOf(id)
    const total = ids.reduce((n, id) => n + size(id), 0)
    const pages = Math.max(1, Math.ceil(total / perPage))
    const at = Math.min(pages, Math.max(1, page))
    const start = (at - 1) * perPage
    const on = [] // [section, its first question's place in the whole list]
    let place = 0
    for (const id of ids) {
      if (place < start + perPage && place + size(id) > start) on.push([id, place])
      place += size(id)
    }
    const missing = on.map(([id]) => id).filter((id) => !read.has(id))
    if (!missing.length) {
      const shown = on.flatMap(([id, first]) => read.get(id).slice(Math.max(0, start - first), start + perPage - first))
      return { total, pages, page: at, start, shown }
    }
    await fetchAll(missing) // then count again, in case a size was not right
  }
}

/** loadPage as a hook. `options` must be memoised. While the next page loads, the last one stays, with busy true. */
export function usePage(bankId, options) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState({})
  useLayoutEffect(() => {
    let live = true
    loadPage(bankId, options.ids, options).then(
      (list) => live && setResult({ options, attempt, list }),
      (error) => live && setResult({ options, attempt, error }),
    )
    return () => {
      live = false
    }
  }, [bankId, options, attempt])
  const busy = result.options !== options || result.attempt !== attempt
  return { list: result.list, busy, error: busy ? undefined : result.error, retry: () => setAttempt((n) => n + 1) }
}
