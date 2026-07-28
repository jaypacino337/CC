import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { Boot } from './components/Boot'
import { CatField } from './components/CatField'
import { StatusBar } from './components/StatusBar'
import { Tape, TopBar } from './components/TopBar'
import CatScan from './pages/CatScan'
import Pro from './pages/Pro'
import Terminal from './pages/Terminal'

/** Anchor links aside, every route change starts at the top. */
function ScrollReset() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) return
    window.scrollTo({ top: 0 })
  }, [pathname, hash])
  return null
}

export default function App() {
  return (
    <>
      <div className="ambient" aria-hidden="true" />
      <CatField />
      <Boot />

      <TopBar />
      <Tape />
      <ScrollReset />

      <main>
        <Routes>
          <Route path="/" element={<Terminal />} />
          <Route path="/scan" element={<CatScan />} />
          <Route path="/pro" element={<Pro />} />
          <Route path="*" element={<Terminal />} />
        </Routes>
      </main>

      <StatusBar />

      <div className="scanlines" aria-hidden="true" />
      <div className="vignette" aria-hidden="true" />
    </>
  )
}
