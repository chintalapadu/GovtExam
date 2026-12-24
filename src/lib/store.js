import { useSyncExternalStore } from 'react'
import { readPrefs } from './look.js'
import { remark } from './remark.js'

const KEY = 'govt-exam-practice-v1'

const initial = {
  // answers[bank][section][questionId]: the chosen option when right, -(option + 1) when wrong
  answers: {},
  // saved[bank][section][questionId]: 1
  saved: {},
  days: {}, // 'YYYY-MM-DD' -> questions answered
  tests: [], // finished tests, newest first
  active: null, // test in progress
  last: null, // { path, bank, label } of the last practice page
  remarked: 1, // saved answers were checked against the corrected questions
  prefs: readPrefs(), // { mode, palette, size, lang }
}

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY))
    if (raw && typeof raw === 'object') {
      const answers = raw.remarked ? raw.answers : remark(raw.answers || {})
      return { ...initial, ...raw, answers: answers || {}, remarked: 1, prefs: readPrefs(raw.prefs) }
    }
  } catch {
    // Private mode or damaged data: start fresh.
  }
  return initial
}

let state = load()
const listeners = new Set()

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // Storage is full or blocked. The app still works for this visit.
  }
}

function set(patch) {
  state = { ...state, ...patch }
  persist()
  listeners.forEach((l) => l())
}

// Keep two open tabs in step.
window.addEventListener('storage', (e) => {
  if (e.key !== KEY) return
  state = load()
  listeners.forEach((l) => l())
})

export const getState = () => state
export function useStore(selector) {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => selector(state),
  )
}

export const isRight = (v) => v >= 0
export const choiceOf = (v) => (v === undefined ? undefined : v >= 0 ? v : -v - 1)
export const encode = (choice, answer) => (choice === answer ? choice : -(choice + 1))

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** entries: [{ section, id, choice, answer }] */
export function recordAnswers(bank, entries) {
  if (!entries.length) return
  const bankAnswers = { ...state.answers[bank] }
  const copied = new Set()
  for (const { section, id, choice, answer } of entries) {
    if (!copied.has(section)) {
      bankAnswers[section] = { ...bankAnswers[section] }
      copied.add(section)
    }
    bankAnswers[section][id] = encode(choice, answer)
  }
  const day = dayKey()
  set({
    answers: { ...state.answers, [bank]: bankAnswers },
    days: { ...state.days, [day]: (state.days[day] || 0) + entries.length },
  })
}

export function clearAnswer(bank, section, id) {
  const next = { ...state.answers[bank]?.[section] }
  delete next[id]
  set({ answers: { ...state.answers, [bank]: { ...state.answers[bank], [section]: next } } })
}

export function toggleSaved(bank, section, id) {
  const next = { ...state.saved[bank]?.[section] }
  if (next[id]) delete next[id]
  else next[id] = 1
  set({ saved: { ...state.saved, [bank]: { ...state.saved[bank], [section]: next } } })
}

export const setPrefs = (p) => set({ prefs: { ...state.prefs, ...p } })
export const setLast = (last) => set({ last })
export const setActive = (active) => set({ active })
export const finishTest = (test) => set({ active: null, tests: [test, ...state.tests].slice(0, 30) })
export const resetAll = () => set({ ...initial, prefs: state.prefs })

export const percent = (part, whole) => `${Math.round((part / whole) * 100)}%`

/** Right, wrong and total answered for one section. */
export function tally(sectionAnswers) {
  let right = 0
  let wrong = 0
  for (const k in sectionAnswers) {
    if (isRight(sectionAnswers[k])) right++
    else wrong++
  }
  return { right, wrong, done: right + wrong }
}

export function bankTally(bankAnswers) {
  const sum = { right: 0, wrong: 0, done: 0 }
  for (const s in bankAnswers) {
    const t = tally(bankAnswers[s])
    sum.right += t.right
    sum.wrong += t.wrong
    sum.done += t.done
  }
  return sum
}

export const countSaved = (bankSaved) =>
  Object.values(bankSaved || {}).reduce((n, s) => n + Object.keys(s).length, 0)

/** Days in a row with practice. Today not yet practised does not break the run. */
export function streak(days) {
  const d = new Date()
  if (!days[dayKey(d)]) d.setDate(d.getDate() - 1)
  let n = 0
  while (days[dayKey(d)]) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}
