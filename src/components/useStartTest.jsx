import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Confirm } from './Bits.jsx'
import { startTest } from '../lib/tests.js'
import { useStore } from '../lib/store.js'

/** Starts a test, asking first when another one is still open. Show `notice` on the page. */
export default function useStartTest() {
  const navigate = useNavigate()
  const active = useStore((s) => s.active)
  const [waiting, setWaiting] = useState(null)
  const [state, setState] = useState('idle')

  const begin = async (options) => {
    setWaiting(null)
    setState('busy')
    try {
      await startTest(options)
      navigate('/test')
    } catch {
      setState('error')
    }
  }

  const notice = (
    <>
      {state === 'error' && <p className="no" role="alert">The test did not load. Check your internet connection and try again.</p>}
      {waiting && (
        <Confirm title="Start a new test?" yes="Start new test" danger onNo={() => setWaiting(null)} onYes={() => begin(waiting)}>
          “{active?.title}” is still open. Starting a new test deletes its answers.
        </Confirm>
      )}
    </>
  )
  return { start: (options) => (active ? setWaiting(options) : begin(options)), busy: state === 'busy', notice }
}
