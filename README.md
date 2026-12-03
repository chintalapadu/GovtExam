# Govt Exam Practice

A React app for students preparing for government exams. It has 19,451 questions in 7 papers. Two papers are in English and Telugu.

| Paper | Questions |
| --- | --- |
| Group 2 (English and Telugu) | 6,701 |
| History & Geography GK | 5,000 |
| Parmar GK | 4,000 |
| UGC NET History, Paper II | 1,500 |
| Science & Technology | 1,000 |
| Polity, Society, S&T (English and Telugu) | 750 |
| Field Officer (Level 4), 5 mock tests | 500 |

## What students can do

- Open a paper, pick a topic and tap an option to see the answer.
- Take timed tests, with or without minus marking.
- Take the five 90-minute Field Officer mock tests.
- Redo mistakes, save questions and see progress.
- Switch between English, Telugu or both, dark theme and larger text.

Progress is saved in the browser. There is no login and no server.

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
