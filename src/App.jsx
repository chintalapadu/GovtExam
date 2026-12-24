import { useEffect, useLayoutEffect, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import Appearance from './components/Appearance.jsx'
import { Empty } from './components/Bits.jsx'
import Icon from './components/Icon.jsx'
import { applyLook } from './lib/look.js'
import { useStore } from './lib/store.js'
import Home from './pages/Home.jsx'
import Bank from './pages/Bank.jsx'
import Practice from './pages/Practice.jsx'
import TestSetup from './pages/TestSetup.jsx'
import TestRun from './pages/TestRun.jsx'
import Result from './pages/Result.jsx'
import Review from './pages/Review.jsx'
import Progress from './pages/Progress.jsx'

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
  const [looking, setLooking] = useState(false)

  useEffect(() => {
    window.scrollTo(0, 0) // newer browsers return a promise here, so it must not be returned
  }, [pathname])

  useLayoutEffect(() => applyLook(prefs), [prefs])

  return (
    <>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main').focus() }}>
        Skip to content
      </a>
      <header className={`top${inTest ? ' in-test' : ''}`}>
        <div className="top-in">
          <Link to="/" className="brand">
            <span className="brand-mark" aria-hidden="true"><i /><i /><i /><i /></span>
            <span>Govt Exam Practice</span>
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
          <button className="look-btn" aria-haspopup="dialog" aria-label="Appearance: theme and text size" onClick={() => setLooking(true)}>
            <Icon name="look" /> <span>Theme</span>
          </button>
        </div>
      </header>
      <main id="main" tabIndex={-1} className={inTest ? 'in-test' : ''}>
        {active && !inTest && pathname !== '/' && (
          <Link to="/test" className="resume">
            <span className="resume-t">Test open: <b>{active.title}</b></span>
            <span className="resume-go">Resume</span>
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
          <Route path="*" element={<Empty title="This page does not exist" action={<Link className="btn" to="/">See all papers</Link>} />} />
        </Routes>
      </main>
      {looking && <Appearance onClose={() => setLooking(false)} />}
    </>
  )
}
