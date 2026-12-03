import { loadSections } from './content.js'
import { finishTest, getState, recordAnswers, setActive } from './store.js'

function shuffle(list) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Builds a test and stores it as the one in progress. Mock tests keep their order. */
export async function startTest({ bank, sectionIds, count, minutes, negative = 0, title, mock }) {
  const all = await loadSections(bank.id, sectionIds)
  const picked = mock ? all : shuffle(all).slice(0, count)
  setActive({
    id: Date.now().toString(36), bank: bank.id, title, mock, negative,
    items: picked.map((q) => [q.s, q.i]),
    answers: {}, marked: {}, seen: { 0: 1 }, at: 0,
    total: minutes * 60, left: minutes * 60, paused: false,
  })
}

export async function submitTest() {
  const t = getState().active
  if (!t) return null
  const list = await loadSections(t.bank, [...new Set(t.items.map((x) => x[0]))])
  const byKey = new Map(list.map((q) => [`${q.s}/${q.i}`, q]))
  let right = 0
  let wrong = 0
  const entries = []
  t.items.forEach(([section, id], n) => {
    const choice = t.answers[n]
    if (choice === undefined) return
    const q = byKey.get(`${section}/${id}`)
    if (choice === q.a) right++
    else wrong++
    entries.push({ section, id, choice, answer: q.a })
  })
  if (getState().active?.id !== t.id) return t.id // already submitted
  recordAnswers(t.bank, entries)
  finishTest({
    id: t.id, bank: t.bank, title: t.title, mock: t.mock, negative: t.negative, items: t.items, answers: t.answers,
    right, wrong, skipped: t.items.length - right - wrong, score: right - wrong * t.negative,
    used: t.total - t.left, when: Date.now(),
  })
  return t.id
}

export function clock(sec) {
  const s = Math.max(0, Math.ceil(sec))
  const h = Math.floor(s / 3600)
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0')
  const r = String(s % 60).padStart(2, '0')
  return h ? `${h}:${m}:${r}` : `${m}:${r}`
}

export const points = (n) => String(Math.round(n * 100) / 100)
