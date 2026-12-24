// How papers are grouped on the home page, and the short line under each name.
// A paper that is not listed here still shows, under "More papers", with its own description.
const config = [
  ['Aptitude & Reasoning', {
    'aptitude-basics': 'Group 2 to 4, MTS, constable',
    'aptitude-reasoning': 'SSC, banking, CSAT, APPSC',
  }],
  ['General Studies', {
    'group-2': 'Class 8 to 10 textbooks',
    'history-gk': 'Ancient, medieval, modern',
    'polity-society': 'With APPSC Group 1, 2024',
    'indian-economy': 'Planning, banking, trade, tax',
    'ap-economy': 'Industry, land, farms, MSMEs',
    'science-tech': 'Space, defence, ecology',
    'parmar-gk': 'Geography, science, static GK',
  }],
  ['Exam papers & mock tests', {
    'field-officer': '5 mock tests, Coconut Board',
    'rgukt-maths': '20 mock tests',
  }],
  ['Teaching & subject papers', {
    'ss-methods': 'B.Ed. and TET',
    'ugc-net': 'Paper II, with explanations',
  }],
]

/** Returns [{ title, papers: [{ bank, line }] }] without empty groups. */
export function groupPapers(banks) {
  const listed = new Set(config.flatMap(([, papers]) => Object.keys(papers)))
  const groups = config.map(([title, papers]) => ({
    title,
    papers: Object.entries(papers).flatMap(([id, line]) => {
      const bank = banks.find((b) => b.id === id)
      return bank ? [{ bank, line }] : []
    }),
  }))
  const rest = banks.filter((b) => !listed.has(b.id)).map((bank) => ({ bank, line: bank.blurb }))
  return [...groups, { title: 'More papers', papers: rest }].filter((g) => g.papers.length)
}
