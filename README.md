# Govt Exam Practice

A React app for students preparing for government exams: aptitude papers for each exam, general studies,
mock tests and teaching papers. Some papers are in English and Telugu. The home page shows every paper
with its number of questions.

## What students can do

- Search for a topic, or open a paper and pick one, then tap an option to see the answer.
- Practise easy, medium or hard questions.
- Filter questions by topic, level, words, not answered, mistakes or saved.
- Take timed tests, with or without minus marking.
- Take ready-made tests in the style of each exam, and full mock tests.
- Redo mistakes, save questions and see progress.
- Switch between English, Telugu or both.
- Choose light or dark mode, one of six colour themes and one of four text sizes.

Progress is saved in the browser. There is no login and no server.

Study tips, shortcuts and a 30-day plan are in [docs/exam-tricks.md](docs/exam-tricks.md).
Each exam's pattern, level and sources are in [docs/exam-patterns.md](docs/exam-patterns.md).

## Levels and exam papers

Aptitude questions have a level, `d`: 1 easy, 2 medium, 3 hard. A paper with one level has `level` in
`src/manifest.json`. A paper that mixes levels has an `exam` field:

- `order`: place on the home page, easiest exam first. `overall`: difficulty in words. `pattern`: the text about the exam.
- `tests`: ready-made tests, each with `name`, `count`, `minutes`, `negative` (marks lost for a wrong answer) and
  `mix`, the shares of easy, medium and hard questions.

Its sections have `levels`, the number of easy, medium and hard questions. The importer writes all of this from the
paper list at the end of `scripts/import-content.mjs`. `drawQuestions` in `src/lib/tests.js` picks the test questions.

## Themes

Colours are in `src/themes.css`: one light and one dark block for each theme, all with the same names.
To add a theme, add its two blocks there and its name in `src/lib/look.js`. Keep text contrast at 4.5:1 or more.
A small script in `index.html` sets the saved look before the first paint.

The groups on the home page, and the short line under each paper, are in `src/lib/groups.js`.
Papers with an `exam` field always come first. Any other paper that is not listed there shows under "More papers".

## Run it

Needs Node.js 22 or newer.

```
npm install
npm run dev
```

## Build it

```
npm run build
npm run preview
```

The finished site is in `dist`. Any static web host can serve it.

## Update the questions

Papers from HTML files: put the new files in one folder, with the same file names.
Papers written from notes: edit `content/papers/<paper>/*.txt`. The line format is described in
`scripts/import-content.mjs`. In both cases, then run:

```
npm run import-content -- "path/to/the/html/folder"
```

This rebuilds `public/data` and `src/manifest.json`.

Two folders change questions that come from the HTML files, by question id:

- `content/explanations/<paper>.json`: explanations for papers whose source has none.
- `content/corrections/corrections.json`: fixed wording, options or answers. These win over everything else.

## Replacement questions for Group 2

Files in `content/group-2/<section>/p<from>-<to>.txt` replace the mechanically made
questions of those PDF pages during the import. Each question is a block of seven
lines, `English | Telugu`: topic, question, correct option, three wrong options,
explanation. The import shuffles the option order.
