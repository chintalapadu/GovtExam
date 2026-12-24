// Questions whose right option was corrected in December 2026: paper -> section -> id -> right option now.
// Saved answers are marked again once, so an old "right" does not stay right by mistake.
const MOVED = {
  'polity-society': {
    'indian-polity-laxmikanth': { 216: 2 },
    'science-and-technology': { 666: 1 },
  },
  'history-gk': {
    'geography': { 31: 1, 70: 0, 123: 3, 169: 1 },
    'ancient': { 1847: 3, 2088: 2, 2245: 1 },
    'medieval': { 2650: 0, 2984: 3 },
    'modern': { 4175: 3 },
  },
  'parmar-gk': {
    'geography': { 271: 0, 616: 2, 813: 1, 846: 1 },
    'economy': { 1211: 0, 1242: 2 },
    'chemistry': { 2135: 1 },
    'static-gk': { 3959: 0 },
  },
  'science-tech': {
    'science-and-technology': { 50: 2, 302: 0, 502: 0 },
  },
}

/** Marks saved answers to those questions again. The choice itself does not change. */
export function remark(answers) {
  const next = { ...answers }
  for (const [bank, sections] of Object.entries(MOVED)) {
    if (!next[bank]) continue
    next[bank] = { ...next[bank] }
    for (const [section, ids] of Object.entries(sections)) {
      if (!next[bank][section]) continue
      const list = (next[bank][section] = { ...next[bank][section] })
      for (const [id, answer] of Object.entries(ids)) {
        if (list[id] === undefined) continue
        const choice = list[id] >= 0 ? list[id] : -list[id] - 1
        list[id] = choice === answer ? choice : -(choice + 1)
      }
    }
  }
  return next
}
