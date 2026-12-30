import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { clearToken } from '../lib/auth'
import AdminHeader from './AdminHeader'
import AdminLanguageProvider from './AdminLanguageProvider'

const WELCOME_DURATION = 0.5
const WELCOME_REDUCED_DURATION = 0.3
const WELCOME_Y = 12

export default function AdminLayout() {
  return (
    <AdminLanguageProvider>
      <AdminLayoutContent />
    </AdminLanguageProvider>
  )
}

function AdminLayoutContent() {
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const rootRef = useRef(null)
  const overlayRef = useRef(null)
  const contentRef = useRef(null)
  const [arrival] = useState(() => {
    const params = new URLSearchParams(location.search)
    const shouldWelcome = params.get('welcome') === '1'
    params.delete('welcome')
    const search = params.toString()
    return {
      shouldWelcome,
      destination: { pathname: location.pathname, search: search ? `?${search}` : '', hash: location.hash },
      state: location.state,
    }
  })
  const { shouldWelcome } = arrival
  const [welcomeActive, setWelcomeActive] = useState(shouldWelcome)

  // Remove the one-shot arrival flag so refreshes don't replay the animation.
  useEffect(() => {
    if (!arrival.shouldWelcome) return
    navigate(arrival.destination, { replace: true, state: arrival.state })
  }, [arrival, navigate])

  useGSAP(
    () => {
      if (!shouldWelcome) return
      const overlay = overlayRef.current
      const content = contentRef.current
      if (!overlay || !content) return

      const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      const duration = reducedMotion ? WELCOME_REDUCED_DURATION : WELCOME_DURATION

      const timeline = gsap.timeline({
        onComplete: () => {
          gsap.set(content, { clearProps: 'transform,opacity' })
          setWelcomeActive(false)
        },
      })

      timeline.to(overlay, { opacity: 0, duration, ease: 'power2.out' }, 0)
      if (reducedMotion) {
        timeline.fromTo(content, { opacity: 0 }, { opacity: 1, duration, ease: 'power2.out' }, 0)
      } else {
        timeline.fromTo(
          content,
          { y: WELCOME_Y, opacity: 0 },
          { y: 0, opacity: 1, duration, ease: 'power2.out' },
          0,
        )
      }
    },
    { scope: rootRef },
  )

  function logout() {
    clearToken()
    queryClient.clear()
    navigate('/admin/login', { replace: true })
  }

  return (
    <div ref={rootRef} className="min-h-screen bg-login-surface-container">
      {welcomeActive && (
        <div
          ref={overlayRef}
          className="pointer-events-none fixed inset-0 z-50 bg-login-espresso"
          aria-hidden="true"
        ></div>
      )}
      <div ref={contentRef} className="flex min-h-screen flex-col">
        <AdminHeader onLogout={logout} />
        <main className="mx-auto w-full max-w-6xl flex-1 px-login-gutter-lg py-login-gutter-xl md:px-login-page-margin md:py-login-section">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
