import { useEffect, useRef } from 'react'
import { Link, NavLink, useLocation } from 'react-router'

const LINKS = [
  { to: '/admin/orders', label: 'Orders' },
  { to: '/admin/products', label: 'Products' },
  { to: '/admin/categories', label: 'Categories' },
  { to: '/admin/stats', label: 'Statistics' },
]

function navLinkClass({ isActive }) {
  return `shrink-0 rounded-login-full border px-login-gutter-md py-login-gutter-sm font-login-label text-login-label-lg transition-colors duration-login-state-change ease-login-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent ${
    isActive
      ? 'border-login-accent bg-login-roasted-umber text-login-ivory-cream'
      : 'border-transparent text-login-warm-sand hover:bg-login-roasted-umber hover:text-login-ivory-cream'
  }`
}

export default function AdminHeader({ onLogout }) {
  const location = useLocation()
  const mobileNavRef = useRef(null)

  // Keep the active pill visible in the horizontally scrollable mobile nav.
  useEffect(() => {
    const nav = mobileNavRef.current
    if (!nav || nav.clientWidth === 0) return
    const active = nav.querySelector('[aria-current="page"]')
    if (!active) return
    const navRect = nav.getBoundingClientRect()
    const activeRect = active.getBoundingClientRect()
    const left =
      nav.scrollLeft +
      activeRect.left -
      navRect.left -
      (navRect.width - activeRect.width) / 2
    nav.scrollLeft = Math.max(0, left)
  }, [location.pathname])

  return (
    <header className="sticky top-0 z-30 border-b border-login-warm-chestnut bg-login-espresso text-login-ivory-cream">
      <div className="mx-auto max-w-6xl px-login-gutter-lg md:px-login-page-margin">
        <div className="flex h-16 items-center justify-between gap-login-gutter-lg">
          <div className="flex items-center gap-login-gutter-xl">
            <Link
              to="/admin/orders"
              className="flex items-center gap-login-gutter-sm rounded-login-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent"
            >
              <span
                className="inline-flex h-8 w-8 items-center justify-center rounded-login-full border border-login-accent bg-login-roasted-umber font-login-display text-login-title-lg text-login-ivory-cream"
                aria-hidden="true"
              >
                V
              </span>
              <span className="font-login-label text-login-label-sm uppercase text-login-ivory-cream">
                Vitrina
              </span>
            </Link>

            <nav aria-label="Primary" className="hidden items-center gap-login-gutter-xs md:flex">
              {LINKS.map((link) => (
                <NavLink key={link.to} to={link.to} className={navLinkClass}>
                  {link.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-login-gutter-md">
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex cursor-pointer items-center gap-login-gutter-xs rounded-login-full border border-login-warm-chestnut px-login-gutter-md py-login-gutter-sm font-login-label text-login-label-lg text-login-warm-sand transition-colors duration-login-state-change ease-login-state-change hover:bg-login-roasted-umber hover:text-login-ivory-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent"
            >
              <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
                logout
              </span>
              <span>Log out</span>
            </button>
          </div>
        </div>

        <nav
          ref={mobileNavRef}
          aria-label="Primary"
          className="flex items-center gap-login-gutter-xs overflow-x-auto pb-login-gutter-sm [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden"
        >
          {LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} className={navLinkClass}>
              {link.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  )
}
