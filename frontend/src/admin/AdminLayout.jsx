import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { clearToken } from '../lib/auth'

const WELCOME_DURATION = 0.5
const WELCOME_REDUCED_DURATION = 0.3
const WELCOME_Y = 12

const LINKS = [
  { to: '/admin/orders', label: 'Orders' },
  { to: '/admin/products', label: 'Products' },
  { to: '/admin/categories', label: 'Categories' },
  { to: '/admin/stats', label: 'Statistics' },
]

export default function AdminLayout() {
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
    <div ref={rootRef} className="min-h-screen bg-slate-100">
      {welcomeActive && (
        <div
          ref={overlayRef}
          className="pointer-events-none fixed inset-0 z-50 bg-login-espresso"
          aria-hidden="true"
        ></div>
      )}
      <div ref={contentRef} className="min-h-screen">
        <header className="sticky top-0 z-10 border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
            <span className="font-semibold text-slate-900">Vitrina</span>
            <nav className="flex flex-1 gap-1 overflow-x-auto">
              {LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-1.5 text-sm font-medium ${
                      isActive ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>
            <button type="button" onClick={logout} className="text-sm text-slate-500 hover:text-slate-900">
              Log out
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
