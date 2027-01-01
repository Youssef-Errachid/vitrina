import { useEffect, useRef } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import vitrenaLogo from '../assets/landing/vitrenaLogo.webp'
import AdminLanguageSwitcher from './AdminLanguageSwitcher'
import { useAdminLang } from './adminLangContext'

const LINKS = [
  { to: '/admin/orders', key: 'navOrders' },
  { to: '/admin/products', key: 'navProducts' },
  { to: '/admin/categories', key: 'navCategories' },
  { to: '/admin/stats', key: 'navStats' },
  { to: '/admin/settings', key: 'navSettings' },
]

function navLinkClass({ isActive }) {
  return `shrink-0 rounded-login-full border px-login-gutter-md py-login-gutter-sm font-login-label text-login-label-lg transition-colors duration-login-state-change ease-login-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent ${
    isActive
      ? 'border-login-accent bg-login-roasted-umber text-login-ivory-cream'
      : 'border-transparent text-login-warm-sand hover:bg-login-roasted-umber hover:text-login-ivory-cream'
  }`
}

export default function AdminHeader({ onLogout }) {
  const { lang, t } = useAdminLang()
  const location = useLocation()
  const mobileNavRef = useRef(null)

  // Keep the active pill visible in the horizontally scrollable mobile nav.
  useEffect(() => {
    const nav = mobileNavRef.current
    if (!nav) return undefined
    const active = nav.querySelector('[aria-current="page"]')
    if (!active) return undefined

    let frame = null
    let disposed = false

    const scrollToActive = () => {
      if (nav.clientWidth === 0) return
      const navRect = nav.getBoundingClientRect()
      const activeRect = active.getBoundingClientRect()
      const maxScroll = Math.max(0, nav.scrollWidth - nav.clientWidth)
      const target =
        nav.scrollLeft +
        activeRect.left -
        navRect.left -
        (navRect.width - activeRect.width) / 2
      // LTR scrollLeft spans [0, maxScroll]; RTL spans [-maxScroll, 0].
      // Only scrollLeft is set, so the page never moves vertically.
      nav.scrollLeft =
        getComputedStyle(nav).direction === 'rtl'
          ? Math.min(0, Math.max(-maxScroll, target))
          : Math.max(0, Math.min(maxScroll, target))
    }

    const scheduleScroll = () => {
      if (disposed) return
      if (typeof requestAnimationFrame !== 'function') {
        scrollToActive()
        return
      }
      if (frame !== null) cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        frame = null
        scrollToActive()
      })
    }

    scheduleScroll()
    // Re-measure once webfonts and the new direction/lang labels have settled.
    if (document.fonts?.ready) {
      document.fonts.ready.then(scheduleScroll, () => {})
    }
    const observer =
      typeof ResizeObserver === 'function' ? new ResizeObserver(scheduleScroll) : null
    observer?.observe(nav)
    observer?.observe(active)

    return () => {
      disposed = true
      if (frame !== null) cancelAnimationFrame(frame)
      observer?.disconnect()
    }
  }, [lang, location.pathname])

  return (
    <header className="sticky top-0 z-30 border-b border-login-warm-chestnut bg-login-espresso text-login-ivory-cream">
      <div className="mx-auto max-w-6xl px-login-gutter-lg md:px-login-page-margin">
        <div className="flex h-16 items-center justify-between gap-login-gutter-lg">
          <div className="flex items-center gap-login-gutter-xl">
            <Link
              to="/admin/orders"
              className="flex items-center gap-login-gutter-sm rounded-login-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent"
            >
              <img
                src={vitrenaLogo}
                alt="Vitrina"
                width={480}
                height={160}
                className="h-8 w-auto mix-blend-screen"
              />
            </Link>

            <nav aria-label={t('primaryNav')} className="hidden items-center gap-login-gutter-xs md:flex">
              {LINKS.map((link) => (
                <NavLink key={link.to} to={link.to} className={navLinkClass}>
                  {t(link.key)}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-login-gutter-sm">
            <AdminLanguageSwitcher />
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex cursor-pointer items-center gap-login-gutter-xs rounded-login-full border border-login-warm-chestnut px-login-gutter-md py-login-gutter-sm font-login-label text-login-label-lg text-login-warm-sand transition-colors duration-login-state-change ease-login-state-change hover:bg-login-roasted-umber hover:text-login-ivory-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent"
            >
              <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
                logout
              </span>
              <span>{t('logout')}</span>
            </button>
          </div>
        </div>

        <nav
          ref={mobileNavRef}
          aria-label={t('primaryNav')}
          className="flex items-center gap-login-gutter-xs overflow-x-auto pb-login-gutter-sm [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden"
        >
          {LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} className={navLinkClass}>
              {t(link.key)}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  )
}
