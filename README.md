# Govt Exam Practice

A React app for students preparing for government exams. It has 29,325 questions in 12 papers. Four papers are in English and Telugu.

| Paper | Questions |
| --- | --- |
| Group 2 (English and Telugu) | 6,909 |
| History & Geography GK | 5,072 |
| Parmar GK | 4,094 |
| UGC NET History, Paper II | 1,500 |
| Science & Technology | 1,059 |
| Polity, Society, S&T (English and Telugu) | 792 |
| Field Officer (Level 4), 5 mock tests | 500 |
| RGUKT Mathematics, 20 mock tests | 600 |
| A.P. Economy, Telugu notes (English and Telugu) | 383 |
| Indian Economy, 31 sections | 4,058 |
| Social Studies Teaching Methods, B.Ed. (English and Telugu) | 1,020 |
| Aptitude & Reasoning, 27 topics | 3,338 |

## What students can do

- Open a paper, pick a topic and tap an option to see the answer.
- Take timed tests, with or without minus marking.
- Take the five 90-minute Field Officer mock tests or the twenty 45-minute RGUKT Mathematics mock tests.
- Redo mistakes, save questions and see progress.
- Switch between English, Telugu or both, dark theme and larger text.

Progress is saved in the browser. There is no login and no server.

Study tips, shortcuts and a 30-day plan are in [docs/exam-tricks.md](docs/exam-tricks.md).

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

Put the new HTML files in one folder, with the same file names, then run:

```
npm run import-content -- "path/to/that/folder"
```

This rebuilds `public/data` and `src/manifest.json`.

## Replacement questions for Group 2

Files in `content/group-2/<section>/p<from>-<to>.txt` replace the mechanically made
questions of those PDF pages during the import. Each question is a block of seven
lines, `English | Telugu`: topic, question, correct option, three wrong options,
explanation. The import shuffles the option order.
