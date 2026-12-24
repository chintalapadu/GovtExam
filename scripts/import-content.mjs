// Turns the standalone quiz HTML files into the JSON the app loads.
// Usage: npm run import-content -- "path/to/folder with the HTML files"
import fs from 'node:fs'
import path from 'node:path'

const src = process.argv[2]
if (!src) {
  console.error('Usage: npm run import-content -- "<folder with the HTML files>"')
  process.exit(1)
}
const root = path.resolve(import.meta.dirname, '..')
const outDir = path.join(root, 'public', 'data')

const read = (file) => fs.readFileSync(path.join(src, file), 'utf8').replace(/^\uFEFF/, '')

/** JSON inside <script id="quiz-data">. */
const embedded = (file) =>
  JSON.parse(read(file).match(/<script id="quiz-data" type="application\/json">([\s\S]*?)<\/script>/)[1])

/** JSON assigned to a JS variable on a single line. */
const assigned = (file, name) => {
  const marker = `${name} = `
  const line = read(file).split('\n').find((l) => l.includes(marker + '['))
  const json = line.slice(line.indexOf(marker) + marker.length)
  return JSON.parse(json.slice(0, json.lastIndexOf(']') + 1))
}

const TELUGU = /[\u0C00-\u0C7F]/
/** A number made from the question text (32-bit FNV-1a). */
const textId = (s) => {
  let h = 0x811c9dc5
  for (const ch of s) h = Math.imul(h ^ ch.codePointAt(0), 0x01000193) >>> 0
  return h
}
const slug = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

// ---------- Bilingual "English / తెలుగు" strings (Group 2 file) ----------
const splitPair = (text) => {
  const parts = text.split(' / ')
  if (parts.length === 1) return [text, text]
  const firstTelugu = parts.findIndex((p) => TELUGU.test(p))
  const at = firstTelugu > 0 ? firstTelugu : Math.ceil(parts.length / 2)
  return [parts.slice(0, at).join(' / '), parts.slice(at).join(' / ')]
}
const splitOption = (text) => {
  // Combined questions hold two answers: "en / te ; en / te"
  const bits = text.split(' ; ')
  if (bits.length > 1 && bits.every((b) => b.includes(' / '))) {
    const pairs = bits.map(splitPair)
    return [pairs.map((p) => p[0]).join(' ; '), pairs.map((p) => p[1]).join(' ; ')]
  }
  return splitPair(text)
}
// In damaged source rows, curly punctuation became "?". Put back only the unambiguous cases.
const repairEnglish = (s) =>
  s
    .replace(/(\d)\?(\d)/g, '$1–$2')
    .replace(/([A-Za-z])\?(s|t|re|ve|ll)\b/g, '$1’$2')
    .replace(/(^|[\s(])\?([^?]{1,80}?)\?(?=[\s,.;:)]|$)/g, '$1“$2”')
    .replace(/(\d)\?C\b/g, '$1°C')
    .replace(/El Ni\?o/g, 'El Niño')
    .replace(/([a-z])\?([A-Z])/g, '$1–$2')
    .replace(/([a-z]s)\?(?= [a-z])/g, '$1’')
    .replace(/ \?([A-Za-z ]+)\?\?$/, ' “$1”?')
    .replace(/(\s)\?(\s)/g, '$1–$2')

// ---------- Hand-written replacements for weak Group 2 questions ----------
// content/group-2/<section>/p<from>-<to>.txt replaces the mechanical questions of those PDF pages.
function replaceFiller(rows) {
  // Removed questions that were checked afterwards and found good enough to keep.
  const restore = new Set(JSON.parse(fs.readFileSync(path.join(root, 'content', 'group-2', 'restore.json'), 'utf8')))
  // New wording and explanations for restored questions: id -> [question, Telugu, explanation, Telugu].
  const rewrite = JSON.parse(fs.readFileSync(path.join(root, 'content', 'group-2', 'rewrite.json'), 'utf8'))
  for (const r of rows) {
    const text = rewrite[r.id]
    if (text) r.question = { ...r.question, q: text[0], qt: text[1], e: text[2], et: text[3] }
  }
  const isFiller = (q) =>
    /^(According to the (text|passage|textbook)|Which statement|What does the (text|textbook|passage))/.test(q.q) ||
    /^The (text|passage) /.test(q.e)
  const dir = path.join(root, 'content', 'group-2')
  if (!fs.existsSync(dir)) return
  // Saved progress is keyed by id, so an id must not move when other files are added.
  // Class 8 History came first and keeps its running numbers; other books number by page range.
  const bases = ['grade-8-geography', 'grade-8-politics', 'grade-9-economics', 'grade-10-history',
    'grade-10-geography', 'grade-10-politics', 'grade-10-economics', 'ap-geography-supplement']
  let historyId = 100000
  // How many questions each history file had at first. Ones appended later number by page range instead.
  const firstHistory = { 171: 11, 181: 11, 191: 7, 201: 10, 211: 9, 221: 7, 231: 7, 241: 7, 251: 8, 261: 6, 271: 6, 281: 5, 291: 2 }
  for (const section of fs.readdirSync(dir).filter((f) => !f.endsWith('.json')).sort()) {
    for (const file of fs.readdirSync(path.join(dir, section)).sort()) {
      const [, from, to] = file.match(/^p([0-9]+)-([0-9]+)[.]txt$/)
      const pages = `${+from}-${+to}`
      const here = (r) => slug(r.section) === section && r.question.p === pages
      const blocks = [[]]
      for (const raw of fs.readFileSync(path.join(dir, section, file), 'utf8').split(String.fromCharCode(10))) {
        const l = raw.trim()
        if (!l) blocks.push([])
        else if (!l.startsWith('#')) blocks.at(-1).push(l)
      }
      const added = blocks.filter((x) => x.length)
        .map((lines, n) => {
          const pairs = lines.map((l) => l.split(' | '))
          if (pairs.length !== 7 || pairs.some((x) => x.length !== 2)) throw new Error(`Bad block in ${section}/${file}: ${lines[1]}`)
          const [topic, q, ...rest] = pairs
          const options = rest.slice(0, 4)
          if (new Set(options.map((o) => o[0])).size !== 4) throw new Error(`Repeated option: ${q[0]}`)
          const base = bases.indexOf(section)
          if (base < 0 && section !== 'grade-8-history') throw new Error(`No id range for ${section}`)
          const id = base >= 0 ? (base + 1) * 1000000 + +from * 100 + n
            : n < firstHistory[+from] ? historyId++ : 9000000 + +from * 100 + n
          const answer = (id * 7 + Math.floor(id / 4)) % 4 // the file lists the right option first
          const placed = options.slice(1)
          placed.splice(answer, 0, options[0])
          return {
            id, section: rows.find((r) => slug(r.section) === section).section, topic: topic[0],
            question: { q: q[0], qt: q[1], o: placed.map((o) => o[0]), ot: placed.map((o) => o[1]), a: answer,
              e: rest[4][0], et: rest[4][1], p: pages },
          }
        })
      const kept = rows.filter((r) => !(here(r) && isFiller(r.question) && !restore.has(r.id)))
      const at = kept.findIndex((r) => slug(r.section) === section && parseInt(r.question.p) > +from)
      kept.splice(at < 0 ? kept.findLastIndex((r) => slug(r.section) === section) + 1 : at, 0, ...added)
      console.log(`   ${section} ${pages}: removed ${rows.length - kept.length + added.length}, added ${added.length}`)
      rows.splice(0, rows.length, ...kept)
    }
  }
}

const corrections = JSON.parse(fs.readFileSync(path.join(root, 'content', 'corrections', 'corrections.json'), 'utf8'))
const banks = []
/** rows: [{section, sectionTe, topic, topicTe, ...question}] in display order */
function addBank(meta, rows, extra = {}) {
  // content/extra/<paper>.json adds questions to thin topics. The right option is listed first.
  // Ids follow file order, so add new entries at the end only.
  const file = path.join(root, 'content', 'extra', `${meta.id}.json`)
  if (fs.existsSync(file)) {
    JSON.parse(fs.readFileSync(file, 'utf8')).forEach(({ section, topic, q, qt, o, ot }, n) => {
      const like = rows.find((r) => r.section === section && r.topic === topic)
      if (!like) throw new Error(`No topic ${section} / ${topic} in ${meta.id}`)
      const id = 8000000 + n
      const a = (id * 7 + Math.floor(id / 4)) % 4
      const place = (list) => [...list.slice(1, a + 1), list[0], ...list.slice(a + 1)]
      rows.push({ ...like, id, question: { q, o: place(o), a, ...(qt && { qt, ot: place(ot) }) } })
    })
  }
  // content/explanations/<paper>.json: id -> explanation, or [English, Telugu].
  // content/corrections/corrections.json: paper -> id -> the fields to change in the source question.
  const byId = new Map(rows.map((r) => [String(r.id), r]))
  const merge = (list, fields) => {
    for (const [id, value] of Object.entries(list)) {
      if (!byId.has(id)) throw new Error(`No question ${id} in ${meta.id}`)
      Object.assign(byId.get(id).question, fields(value))
    }
  }
  const notes = path.join(root, 'content', 'explanations', `${meta.id}.json`)
  if (fs.existsSync(notes)) merge(JSON.parse(fs.readFileSync(notes, 'utf8')), (v) => (Array.isArray(v) ? { e: v[0], et: v[1] } : { e: v }))
  merge(corrections[meta.id] || {}, (v) => v)
  const sections = new Map()
  for (const r of rows) {
    if (!sections.has(r.section))
      sections.set(r.section, { id: slug(r.section), name: r.section, nameTe: r.sectionTe, ...r.sectionMeta, topics: new Map(), questions: [] })
    const s = sections.get(r.section)
    if (!s.topics.has(r.topic)) s.topics.set(r.topic, { name: r.topic, nameTe: r.topicTe, count: 0 })
    s.topics.get(r.topic).count++
    s.questions.push({ i: r.id, t: [...s.topics.keys()].indexOf(r.topic), ...r.question })
  }
  fs.mkdirSync(path.join(outDir, meta.id), { recursive: true })
  const list = [...sections.values()].map((s) => {
    for (const q of s.questions) {
      const ok = q.q && q.o.length === 4 && Number.isInteger(q.a) && q.a >= 0 && q.a < 4
      if (!ok || (q.ot && q.ot.length !== 4)) throw new Error(`Bad question ${meta.id}/${s.id}/${q.i}`)
    }
    if (new Set(s.questions.map((q) => q.i)).size !== s.questions.length) throw new Error(`Duplicate id in ${meta.id}/${s.id}`)
    fs.writeFileSync(path.join(outDir, meta.id, `${s.id}.json`), JSON.stringify(s.questions))
    return {
      id: s.id, name: s.name, nameTe: s.nameTe, subtitle: s.subtitle,
      count: s.questions.length, topics: [...s.topics.values()],
      // questions per level, only where a paper mixes levels
      ...(meta.exam && { levels: [1, 2, 3].map((d) => s.questions.filter((q) => q.d === d).length) }),
    }
  })
  if (new Set(list.map((s) => s.id)).size !== list.length) throw new Error(`Duplicate section in ${meta.id}`)
  banks.push({ ...meta, count: rows.length, ...extra, sections: list })
  console.log(meta.id.padEnd(16), String(rows.length).padStart(5), 'questions', list.length, 'sections')
}

fs.rmSync(outDir, { recursive: true, force: true })

// ---------- Group 2 ----------
{
  const data = assigned('Group 2 Related.html', 'window.QUIZ_DATA')
  const order = ['Grade 8 - History', 'Grade 8 - Geography', 'Grade 8 - Politics', 'Grade 9 - Economics',
    'Grade 10 - History', 'Grade 10 - Geography', 'Grade 10 - Politics', 'Grade 10 - Economics']
  const rank = (s) => (order.indexOf(s) + 1 || 99)
  let englishOnly = 0
  const rows = data
    .sort((a, b) => rank(a.source) - rank(b.source) || a.pageStart - b.pageStart || a.id - b.id)
    .map((q) => {
      const opts = q.options.map(splitOption)
      const pair = /^The correct pair is /.test(q.explanation)
      let [e, et] = splitPair(q.explanation)
      if (pair) {
        e = `The correct pair is: ${opts[q.answerIndex][0]}.`
        et = `సరైన జత: ${opts[q.answerIndex][1]}.`
      }
      const question = { q: q.q_en, o: opts.map((o) => o[0]), a: q.answerIndex, e, p: q.pages }
      if (TELUGU.test(q.q_te) && !/\?{3,}/.test(q.q_te)) {
        Object.assign(question, { qt: q.q_te, ot: opts.map((o) => o[1]), et })
      } else {
        englishOnly++
        question.q = repairEnglish(question.q)
        question.o = question.o.map(repairEnglish)
        question.e = repairEnglish(question.e)
      }
      const supplement = q.source.startsWith('Supplemental')
      return {
        id: q.id,
        section: supplement ? 'AP Geography Supplement' : q.source.replace(' - ', ' '),
        topic: q.topic.replace(/ - combined facts$/, ''),
        question,
      }
    })
  replaceFiller(rows)
  // The AP supplement also repeats its own questions two at a time. Each half is already asked singly.
  const paired = (r) => r.section === 'AP Geography Supplement' && r.question.q.startsWith('Which pair of answers')
  rows.splice(0, rows.length, ...rows.filter((r) => !paired(r)))
  addBank({
    id: 'group-2', title: 'Group 2', tag: 'APPSC', bilingual: true,
    blurb: 'Social studies from Class 8 to 10 textbooks, plus Andhra Pradesh geography.',
    sectionLabel: 'Books', hasPages: true,
  }, rows)
  console.log('   shown in English only (Telugu damaged in source):', englishOnly)
}

// ---------- Polity, Society, S&T, APPSC ----------
{
  const d = embedded('Polity_Society_ST_APPSC.html')
  addBank({
    id: 'polity-society', title: 'Polity, Society, S&T', tag: 'APPSC', bilingual: true,
    blurb: 'Indian polity, society, science and technology, and the APPSC Group 1 paper of 2024.',
    sectionLabel: 'Subjects',
  }, d.questions.map((q) => {
    const t = d.topics[q.t]
    return {
      id: q.id, section: d.sources[t.s].en, sectionTe: d.sources[t.s].te, topic: t.en, topicTe: t.te,
      question: { q: q.en[0], o: q.en[1], qt: q.te[0], ot: q.te[1], a: q.a },
    }
  }))
}

// ---------- "Section: Topic" banks ----------
const simple = (file, meta, fallback) => {
  const d = embedded(file)
  addBank(meta, d.questions.map((q) => {
    const name = d.topics[q.t]
    const at = name.indexOf(': ')
    return {
      id: q.id,
      section: at > 0 ? name.slice(0, at) : fallback,
      topic: at > 0 ? name.slice(at + 2) : name,
      question: { q: q.q, o: q.o, a: q.a },
    }
  }))
}
simple('History_GK.html', {
  id: 'history-gk', title: 'History & Geography GK', tag: 'General knowledge',
  blurb: 'Ancient, medieval and modern India, with human geography and transport.', sectionLabel: 'Periods',
})
simple('Parmar_GK.html', {
  id: 'parmar-gk', title: 'Parmar GK', tag: 'General knowledge',
  blurb: 'Geography, economy, physics, chemistry, biology, environment and static GK.', sectionLabel: 'Subjects',
})
simple('Science_Technology.html', {
  id: 'science-tech', title: 'Science & Technology', tag: 'General knowledge',
  blurb: 'Space, defence, nuclear energy, ecology, climate, health and national missions.', sectionLabel: 'Subjects',
}, 'Science & Technology')

// ---------- UGC NET ----------
{
  const d = assigned('UGC_Net.html', 'QUIZ_DATA')
  addBank({
    id: 'ugc-net', title: 'UGC NET History', tag: 'Paper II',
    blurb: 'Matching, assertion and reason, chronology and statement questions, all with explanations.',
    sectionLabel: 'Units', types: [...new Set(d.map((q) => q.type))],
  }, d.map((q) => ({
    id: q.id, section: q.category, topic: q.topic,
    question: { q: q.q, o: q.options, a: q.answerIndex, e: q.explanation, k: q.type },
  })))
}

// ---------- Field Officer mock tests ----------
{
  const mocks = assigned('Field_Officer_Level.html', 'MOCK_TESTS')
  addBank({
    id: 'field-officer', title: 'Field Officer (Level 4)', tag: 'Coconut Development Board',
    blurb: 'Five full mock tests: general awareness and coconut sector, 90 minutes each.',
    sectionLabel: 'Mock tests',
    mock: { minutes: 90, parts: { A: 'General Awareness', B: 'Coconut Cultivation, CDB & CPCRI' } },
  }, mocks.flatMap((m) => m.questions.map((q) => ({
    id: q.id, section: m.title, sectionMeta: { subtitle: m.subtitle }, topic: q.topic,
    question: { q: q.q, o: q.options, a: q.answer, e: q.explanation, k: q.part },
  }))))
}

// ---------- RGUKT Mathematics mock tests ----------
{
  const files = ['Set1_v2', 'Set2', 'Set3', 'Set4'].map((s) => `RGUKT_Mathematics_Mock_Tests_${s}.html`)
  const marker = 'const mockTests = '
  const tests = files.flatMap((f) => {
    const text = read(f)
    const from = text.indexOf(marker) + marker.length
    return JSON.parse(text.slice(from, text.indexOf('];', text.indexOf('\n]', from)) + 1))
  })
  const parts = {}
  let id = 0
  const rows = tests.flatMap((t) => t.questions.map((q) => {
    const [, k, unit] = q.unit.match(/^Unit ([IVX]+): (.+)$/)
    parts[k] = unit
    id++
    // Most source questions have the right answer first, so move it. "None of the above" must stay last.
    const o = q.opts.filter((_, i) => i !== q.ans)
    const a = q.opts.some((x) => /^(none|all) of the above/i.test(x)) ? q.ans : (id * 7 + Math.floor(id / 4)) % 4
    o.splice(a, 0, q.opts[q.ans])
    return { id, section: t.title, topic: unit, question: { q: q.q, o, a, e: q.exp, k, m: 1 } }
  }))
  addBank({
    id: 'rgukt-maths', title: 'RGUKT Mathematics', tag: 'RGUKT · APPSC',
    blurb: 'Twenty mock tests covering all ten units, from real analysis to partial differential equations. In a mock test each wrong answer loses 0.33 marks.',
    sectionLabel: 'Mock tests', mock: { minutes: 45, negative: 0.33, partLabel: 'Unit', parts },
  }, rows)
}

// ---------- Papers written from study notes: content/papers/<paper>/*.txt ----------
// "##Section~Telugu name", "#Topic~Telugu name", then one question per line with the right option first:
// English: q|right|wrong|wrong|wrong|explanation. Bilingual: the same with a Telugu field after each.
{
  const papers = [
    {
      id: 'ap-economy', title: 'A.P. Economy', tag: 'APPSC Group 2', bilingual: true, sectionLabel: 'Notes',
      blurb: 'Telugu study notes on the Andhra Pradesh economy: industrial policy 4.0, land use and agriculture, MSMEs, money and banking.',
    },
    {
      id: 'indian-economy', title: 'Indian Economy', tag: 'General studies', sectionLabel: 'Chapters',
      blurb: 'Chapter by chapter: national income, planning, reforms, agriculture, banking, markets, trade, tax and public finance.',
    },
    {
      id: 'ss-methods', title: 'Social Studies Teaching Methods', tag: 'B.Ed. and TET', bilingual: true, sectionLabel: 'Chapters',
      blurb: 'Aims, methods, planning and evaluation in teaching social studies, from a Telugu B.Ed. textbook.',
    },
    // Aptitude papers. level: 1 easy, 2 medium, 3 hard. A question may set its own level in a seventh field.
    // stableIds: the id comes from the question text, so saved progress survives edits to the files.
    {
      id: 'aptitude-basics', title: 'Aptitude & Reasoning: Easy', tag: 'Group 2 level and below', sectionLabel: 'Topics', level: 1, stableIds: true,
      blurb: 'Short aptitude and reasoning questions for Group 2, Group 3, Group 4, Secretariat, MTS and constable exams.',
    },
    {
      id: 'aptitude-reasoning', title: 'Aptitude & Reasoning: Medium', tag: 'SSC · Banking · CSAT · APPSC', sectionLabel: 'Topics', level: 2, stableIds: true,
      blurb: 'Quantitative aptitude and logical reasoning practice, topic by topic, with a worked explanation for every answer.',
    },
    // exam.tests are ready-made timed tests. mix: share of easy, medium and hard questions.
    {
      id: 'ap-constable', title: 'AP Police Constable', tag: 'SLPRB prelims', sectionLabel: 'Topics', stableIds: true,
      blurb: 'Arithmetic and reasoning in the style of the constable preliminary test.',
      exam: {
        order: 1, overall: 'Easy to moderate',
        pattern: 'Prelims: 200 questions in 180 minutes. About 45 are arithmetic and reasoning, going by past papers.',
        tests: [{ name: 'Exam-style test', count: 45, minutes: 40, negative: 0, mix: [0.5, 0.4, 0.1] }],
      },
    },
    {
      id: 'ap-si', title: 'AP Police SI', tag: 'SLPRB prelims, Paper 1', sectionLabel: 'Topics', stableIds: true,
      blurb: 'Arithmetic and mental ability in the style of the Sub-Inspector preliminary test.',
      exam: {
        order: 3, overall: 'Moderate',
        pattern: 'Paper 1: 100 arithmetic and reasoning questions in 180 minutes, SSC standard.',
        tests: [{ name: 'Exam-style test', count: 100, minutes: 180, negative: 0, mix: [0.25, 0.5, 0.25] }],
      },
    },
    {
      id: 'appsc-group-2-aptitude', title: 'APPSC Group 2', tag: 'Screening test, Mental Ability', sectionLabel: 'Topics', stableIds: true,
      blurb: 'Mental ability, logical reasoning and basic numeracy for the Group 2 screening test.',
      exam: {
        order: 2, overall: 'Moderate',
        pattern: 'Screening test: 30 of the 150 questions, about one minute each. A wrong answer costs one third of a mark.',
        tests: [{ name: 'Exam-style test', count: 30, minutes: 30, negative: 1 / 3, mix: [0.3, 0.5, 0.2] }],
      },
    },
    {
      id: 'appsc-group-1-aptitude', title: 'APPSC Group 1', tag: 'Prelims, Paper II', sectionLabel: 'Topics', stableIds: true,
      blurb: 'General mental ability and administrative decisions for the Group 1 preliminary test.',
      exam: {
        order: 5, overall: 'Moderate to hard',
        pattern: 'Paper II: 60 of the 120 questions, about one minute each. A wrong answer costs one third of a mark.',
        tests: [{ name: 'Exam-style test', count: 60, minutes: 60, negative: 1 / 3, mix: [0.15, 0.5, 0.35] }],
      },
    },
    {
      id: 'bank-exams', title: 'Bank Exams', tag: 'IBPS RRB and PO prelims', sectionLabel: 'Topics', stableIds: true,
      blurb: 'Quantitative aptitude and reasoning for bank clerk and officer prelims.',
      exam: {
        order: 4, overall: 'Clerk: easy. PO: moderate',
        pattern: 'RRB clerk prelims: 80 questions in 45 minutes. PO prelims: 70 aptitude and reasoning questions. A wrong answer costs a quarter of a mark.',
        tests: [
          { name: 'Clerk-style test', count: 80, minutes: 45, negative: 0.25, mix: [0.8, 0.2, 0] },
          { name: 'PO-style test', count: 70, minutes: 40, negative: 0.25, mix: [0.15, 0.6, 0.25] },
        ],
      },
    },
  ]
  for (const meta of papers) {
    const dir = path.join(root, 'content', 'papers', meta.id)
    if (!fs.existsSync(dir)) continue
    const fields = meta.bilingual ? 12 : 6
    const rows = []
    let count = 0
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.txt')).sort()) {
      let section = ''
      let sectionTe
      let topic = ''
      let topicTe
      for (const line of fs.readFileSync(path.join(dir, file), 'utf8').split(/\r?\n/)) {
        const l = line.trim()
        if (!l) continue
        if (l.startsWith('##')) { [section, sectionTe] = l.slice(2).split('~').map((x) => x.trim()); continue }
        if (l.startsWith('#')) { [topic, topicTe] = l.slice(1).split('~').map((x) => x.trim()); continue }
        const p = l.split('|').map((x) => x.trim())
        const level = p.length === fields + 1 ? +p.pop() : meta.level
        if (p.length !== fields || p.some((x) => !x) || ![undefined, 1, 2, 3].includes(level)) throw new Error(`Bad line in ${meta.id}/${file}: ${l.slice(0, 60)}`)
        count++
        const id = meta.stableIds ? textId(p[0]) : count
        const a = (id * 7 + Math.floor(id / 4)) % 4
        const place = (list) => [...list.slice(1, a + 1), list[0], ...list.slice(a + 1)]
        const question = meta.bilingual
          ? { q: p[0], qt: p[1], o: place([p[2], p[4], p[6], p[8]]), ot: place([p[3], p[5], p[7], p[9]]), a, e: p[10], et: p[11] }
          : { q: p[0], o: place([p[1], p[2], p[3], p[4]]), a, e: p[5] }
        if (level) question.d = level
        rows.push({ id, section, sectionTe, topic, topicTe, question })
      }
    }
    const { stableIds, ...rest } = meta
    if (stableIds && new Set(rows.map((r) => r.id)).size !== rows.length) throw new Error(`Repeated question in ${meta.id}`)
    addBank(rest, rows)
  }
}

fs.writeFileSync(path.join(root, 'src', 'manifest.json'), JSON.stringify(banks))
console.log('total', banks.reduce((n, b) => n + b.count, 0))
