import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { StatusBar, Tape, TopBar } from './components/Chrome'
import { useSnapshot } from './lib/data'
import Automate from './pages/Automate'
import Calc from './pages/Calc'
import Desk from './pages/Desk'
import Guide from './pages/Guide'
import Venues from './pages/Venues'

function ScrollReset() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) return
    window.scrollTo({ top: 0 })
  }, [pathname, hash])
  return null
}

export default function App() {
  // One snapshot for the whole app — every page reads the same state, so the
  // desk and the calculator can never disagree about what the data says.
  const state = useSnapshot()

  return (
    <>
      <div className="ambient" aria-hidden="true" />

      <TopBar />
      <Tape />
      <ScrollReset />

      <main>
        <Routes>
          <Route path="/" element={<Desk state={state} />} />
          <Route path="/venues" element={<Venues />} />
          <Route path="/calc" element={<Calc state={state} />} />
          <Route path="/guide" element={<Guide />} />
          <Route path="/automate" element={<Automate state={state} />} />
          <Route path="*" element={<Desk state={state} />} />
        </Routes>
      </main>

      <StatusBar state={state} />

      <div className="scanlines" aria-hidden="true" />
      <div className="vignette" aria-hidden="true" />
    </>
  )
}
