// How papers are grouped on the home page, and the short line under each name.
// Papers with an `exam` field in the manifest always go first, easiest first.
// A paper that is not listed here still shows, under "More papers", with its own description.
const examLines = {
  'ap-constable': 'Arithmetic and reasoning',
  'ap-si': 'Arithmetic and mental ability',
  'appsc-group-2-aptitude': 'Mental ability',
  'appsc-group-1-aptitude': 'Mental ability',
  'bank-exams': 'Maths and reasoning',
}

const config = [
  ['Aptitude practice', {
    'aptitude-basics': 'One or two steps, for every exam',
    'aptitude-reasoning': 'SSC, banking, CSAT, APPSC',
  }],
  ['General Studies', {
    'group-2': 'Social studies, Class 8 to 10 books',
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

/** Returns [{ title, papers: [{ bank, line, level }] }] without empty groups. */
export function groupPapers(banks) {
  const listed = new Set(config.flatMap(([, papers]) => Object.keys(papers)))
  const exams = banks.filter((b) => b.exam).sort((a, b) => a.exam.order - b.exam.order)
  const rest = banks.filter((b) => !b.exam && !listed.has(b.id))
  return [
    { title: 'Aptitude by exam', papers: exams.map((bank) => ({ bank, line: examLines[bank.id], level: bank.exam.overall })) },
    ...config.map(([title, papers]) => ({
      title,
      papers: Object.entries(papers).flatMap(([id, line]) => {
        const bank = banks.find((b) => b.id === id)
        return bank ? [{ bank, line }] : []
      }),
    })),
    { title: 'More papers', papers: rest.map((bank) => ({ bank, line: bank.blurb })) },
  ].filter((g) => g.papers.length)
}
