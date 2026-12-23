import { useEffect, useState } from 'react'
import { loadGsapMotion } from '../lib/gsap'

// The GSAP/Lenis layer is split into small modules that load and evaluate one
// task at a time after the landing page's first paint.
export default function LandingMotion(props) {
  const [runner, setRunner] = useState(null)

  useEffect(() => {
    let alive = true

    ;(async () => {
      const api = await loadGsapMotion()
      if (!alive) return
      await new Promise((resolve) => setTimeout(resolve, 0))
      const { default: useLandingMotion } = await import('./useLandingMotion.js')
      if (!alive) return
      setRunner({ Component: useLandingMotion, api })
    })()

    return () => {
      alive = false
    }
  }, [])

  if (!runner) return null
  const Runner = runner.Component
  return <Runner {...props} api={runner.api} />
}
