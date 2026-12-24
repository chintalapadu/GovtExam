import { loadSections } from './content.js'
import { finishTest, getState, recordAnswers, setActive } from './store.js'

function shuffle(list, random) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Splits a whole number by weights. The parts always add up to it. */
function share(total, weights) {
  const sum = weights.reduce((a, b) => a + b, 0)
  const exact = weights.map((w) => (total * w) / sum)
  const parts = exact.map(Math.floor)
  const order = exact.map((_, i) => i).sort((a, b) => (exact[b] - parts[b]) - (exact[a] - parts[a]))
  for (let i = 0, left = total - parts.reduce((a, b) => a + b, 0); i < left; i++) parts[order[i]]++
  return parts
}

/**
 * Picks questions for a test, without repeats and in mixed order.
 * mix: shares of easy, medium and hard questions. A level that runs short is filled from the nearest one.
 * Sections get questions in proportion to their size. Inside a section, new questions come first.
 */
export function drawQuestions(questions, { count, mix, isNew = () => true, random = Math.random }) {
  const total = Math.min(count, questions.length)
  if (!total) return []
  const levels = mix ? [1, 2, 3] : [0]
  const levelOf = (q) => (mix ? q.d || 2 : 0)

  // stock[level][section]: the questions left, best ones last
  const stock = Object.fromEntries(levels.map((l) => [l, new Map()]))
  const sections = new Map() // section -> { want, got }
  for (const q of shuffle(questions, random).sort((a, b) => isNew(a) - isNew(b))) {
    const l = stock[levelOf(q)]
    if (!l.has(q.s)) l.set(q.s, [])
    l.get(q.s).push(q)
    if (!sections.has(q.s)) sections.set(q.s, { want: 0, got: 0 })
    sections.get(q.s).want += total / questions.length
  }

  const size = Object.fromEntries(levels.map((l) => [l, [...stock[l].values()].reduce((n, x) => n + x.length, 0)]))
  const need = Object.fromEntries(share(total, mix || [1]).map((n, i) => [levels[i], n]))
  for (const l of levels) {
    let short = need[l] - size[l]
    if (short <= 0) continue
    need[l] = size[l]
    const near = levels.filter((x) => x !== l).sort((a, b) => Math.abs(a - l) - Math.abs(b - l) || (size[b] - need[b]) - (size[a] - need[a]))
    for (const x of near) {
      const take = Math.min(short, Math.max(0, size[x] - need[x]))
      need[x] += take
      short -= take
    }
  }

  // The scarcest level picks first, because it has the least choice of sections.
  const picked = []
  const lack = (s) => sections.get(s).want - sections.get(s).got
  for (const l of levels.filter((x) => need[x]).sort((a, b) => size[a] / need[a] - size[b] / need[b])) {
    for (let n = need[l]; n > 0; n--) {
      const open = shuffle([...stock[l].keys()].filter((s) => stock[l].get(s).length), random)
      const s = open.reduce((best, x) => (lack(x) > lack(best) ? x : best))
      sections.get(s).got++
      picked.push(stock[l].get(s).pop())
    }
  }
  return shuffle(picked, random)
}

/**
 * Builds a test and stores it as the one in progress.
 * mock: id of a fixed mock test, which keeps its order. exam: name of an exam-style test. level: only this level.
 */
export async function startTest({ bank, sectionIds, count, minutes, negative = 0, title, mock, exam, mix, level }) {
  const all = await loadSections(bank.id, sectionIds)
  const answers = getState().answers[bank.id]
  const picked = mock ? all : drawQuestions(level ? all.filter((q) => q.d === level) : all, {
    count, mix, isNew: (q) => answers?.[q.s]?.[q.i] === undefined,
  })
  setActive({
    id: Date.now().toString(36), bank: bank.id, title, mock, exam, negative,
    items: picked.map((q) => [q.s, q.i]),
    answers: {}, marked: {}, seen: { 0: 1 }, at: 0,
    total: minutes * 60, left: minutes * 60, paused: false,
  })
}

/** What a wrong answer costs, in words. */
export const penalty = (negative) => (negative ? `−${points(negative)} for a wrong answer` : 'no minus marking')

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
    id: t.id, bank: t.bank, title: t.title, mock: t.mock, exam: t.exam, negative: t.negative, items: t.items, answers: t.answers,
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
