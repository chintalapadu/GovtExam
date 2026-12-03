import { useEffect } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import Icon from './components/Icon.jsx'
import { setPrefs, useStore } from './lib/store.js'
import Home from './pages/Home.jsx'
import Bank from './pages/Bank.jsx'
import Practice from './pages/Practice.jsx'
import TestSetup from './pages/TestSetup.jsx'
import TestRun from './pages/TestRun.jsx'
import Result from './pages/Result.jsx'
import Review from './pages/Review.jsx'
import Progress from './pages/Progress.jsx'
import { Empty } from './components/Bits.jsx'

const nav = [
  ['/', 'Papers', 'papers'],
  ['/mistakes', 'Mistakes', 'redo'],
  ['/saved', 'Saved', 'bookmark'],
  ['/progress', 'Progress', 'chart'],
]

export default function App() {
  const { pathname } = useLocation()
  const prefs = useStore((s) => s.prefs)
  const active = useStore((s) => s.active)
  const inTest = pathname === '/test'

  useEffect(() => {
    window.scrollTo(0, 0) // newer browsers return a promise here, so it must not be returned
  }, [pathname])

  useEffect(() => {
    const root = document.documentElement
    if (prefs.theme === 'auto') delete root.dataset.theme
    else root.dataset.theme = prefs.theme
    root.classList.toggle('large', prefs.large)
  }, [prefs.theme, prefs.large])

  const dark =
    prefs.theme === 'dark' || (prefs.theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches)

  return (
    <>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main').focus() }}>
        Skip to content
      </a>
      <header className="top">
        <div className="top-in">
          <Link to="/" className="brand">
            <span className="brand-mark" aria-hidden="true"><i /><i /><i /><i /></span>
            Govt Exam Practice
          </Link>
          {!inTest && (
            <nav className="nav" aria-label="Main">
              {nav.map(([to, label, icon]) => (
                <NavLink key={to} to={to} end={to === '/'}>
                  <Icon name={icon} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
          )}
          <div className="tools">
            <button
              className="icon-btn" aria-pressed={prefs.large} title="Larger text" aria-label="Larger text"
              onClick={() => setPrefs({ large: !prefs.large })}
            >
              <b aria-hidden="true">A+</b>
            </button>
            <button
              className="icon-btn" title={dark ? 'Light theme' : 'Dark theme'}
              aria-label={dark ? 'Use light theme' : 'Use dark theme'}
              onClick={() => setPrefs({ theme: dark ? 'light' : 'dark' })}
            >
              <Icon name={dark ? 'sun' : 'moon'} />
            </button>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} className={inTest ? 'in-test' : ''}>
        {active && !inTest && (
          <Link to="/test" className="resume">
            <span><b>{active.title}</b> is still open.</span>
            <span className="resume-go">Resume test</span>
          </Link>
        )}
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/paper/:bankId" element={<Bank />} />
          <Route path="/paper/:bankId/practice" element={<Practice />} />
          <Route path="/paper/:bankId/new-test" element={<TestSetup />} />
          <Route path="/test" element={<TestRun />} />
          <Route path="/result/:testId" element={<Result />} />
          <Route path="/mistakes" element={<Review kind="wrong" />} />
          <Route path="/saved" element={<Review kind="saved" />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="*" element={<Empty title="This page does not exist" action={<Link className="btn" to="/">Go to papers</Link>} />} />
        </Routes>
      </main>
    </>
  )
}
