import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight, Languages, Menu, X } from 'lucide-react'
import vitrenaLogo from '../../assets/landing/vitrenaLogo.webp'
import { LANDING_LANGS } from '../lang'
import { useLang } from '../../store/useLang'
import { useLandingContent } from '../content'
import PillLink from '../components/PillLink'

const NAV_CLASS =
  'whitespace-nowrap rounded-login-full px-login-gutter-md py-2 font-login-label text-login-label-sm uppercase tracking-[0.08em] text-login-warm-sand/90 transition-colors duration-login-state-change ease-login-state-change hover:bg-login-roasted-umber hover:text-login-ivory-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent'

function navLinks(content, t) {
  return [
    { href: '#collection', label: t(content.header.collection) },
    { href: '#craft', label: t(content.header.craft) },
    { href: '#atelier', label: t(content.header.atelier) },
    { to: '/shop', label: t(content.header.catalog) },
  ]
}

function Brand({ t, content, onClick, className = '' }) {
  return (
    <a
      href="/"
      onClick={onClick}
      className={`group/brand inline-flex shrink-0 items-center rounded-login-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent ${className}`}
    >
      <img
        src={vitrenaLogo}
        alt={t(content.brandName)}
        width={480}
        height={160}
        className="h-8 w-auto mix-blend-screen transition-transform duration-300 ease-out group-hover/brand:scale-[1.03] sm:h-9 group-data-[compact=true]:h-8"
      />
    </a>
  )
}

function LanguageSwitcher({ content, t }) {
  const { lang, setLang } = useLang()
  return (
    <div
      className="inline-flex items-center gap-0.5 rounded-login-full border border-login-warm-chestnut/70 bg-login-roasted-umber/35 p-1 shadow-inner shadow-black/10"
      role="group"
      aria-label={t(content.header.languageLabel)}
    >
      <span
        className="hidden h-6 w-6 place-items-center rounded-login-full bg-login-roasted-umber text-login-warm-sand sm:grid"
        aria-hidden="true"
      >
        <Languages size={13} aria-hidden="true" />
      </span>
      {LANDING_LANGS.map((l) => {
        const active = lang === l.code
        return (
          <button
            key={l.code}
            type="button"
            onClick={() => setLang(l.code)}
            aria-pressed={active}
            aria-label={l.label}
            title={l.label}
            className={`cursor-pointer rounded-login-full px-2.5 py-1 font-login-mono text-login-mono-sm transition-colors duration-login-state-change ease-login-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent ${
              active
                ? 'bg-login-warm-sand text-login-espresso shadow-sm ring-1 ring-login-accent/70'
                : 'text-login-warm-sand/80 hover:bg-login-roasted-umber hover:text-login-ivory-cream'
            }`}
          >
            {l.code.toUpperCase()}
          </button>
        )
      })}
    </div>
  )
}

function MobileMenu({ content, t, onClose, menuRef }) {
  const links = navLinks(content, t)
  return createPortal(
    <div
      ref={menuRef}
      id="landing-mobile-menu"
      data-anim="mobile-menu"
      data-lenis-prevent
      role="dialog"
      aria-modal="true"
      aria-label={t(content.header.mobileNavLabel)}
      className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-login-espresso text-login-ivory-cream lg:hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -end-24 -top-24 h-72 w-72 rounded-login-full bg-login-accent/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="landing-grain pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-soft-light"
      />

      <div className="relative mx-auto flex h-16 w-full max-w-6xl shrink-0 items-center justify-between gap-login-gutter-md border-b border-login-warm-chestnut/60 px-login-gutter-lg">
        <Brand t={t} content={content} onClick={onClose} />
        <button
          type="button"
          onClick={onClose}
          aria-label={t(content.header.closeMenu)}
          className="grid h-11 w-11 cursor-pointer place-items-center rounded-login-full border border-login-warm-chestnut text-login-ivory-cream transition-colors duration-login-state-change ease-login-state-change hover:border-login-accent hover:bg-login-roasted-umber focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <nav
        aria-label={t(content.header.navLabel)}
        className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-login-gutter-md overflow-y-auto px-login-gutter-lg pb-login-section"
      >
        {links.map((link, index) => (
          <a
            key={link.to ?? link.href}
            href={link.to ?? link.href}
            onClick={onClose}
            data-anim="mobile-link"
            className="group flex items-center justify-between border-b border-login-warm-chestnut/50 py-login-gutter-md font-login-headline text-login-headline-lg text-login-ivory-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent"
          >
            <span className="flex items-baseline gap-login-gutter-md">
              <span className="font-login-mono text-login-mono-sm text-login-accent" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="transition-transform duration-300 ease-out group-hover:translate-x-1 rtl:group-hover:-translate-x-1">
                {link.label}
              </span>
            </span>
            <ArrowRight
              size={20}
              aria-hidden="true"
              className="text-login-accent transition-transform duration-300 ease-out group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1"
            />
          </a>
        ))}
        <div data-anim="mobile-link" className="flex flex-wrap items-center gap-login-gutter-md pt-login-gutter-md">
          <PillLink to="/shop" arrow magnetic onClick={onClose}>
            {t(content.header.shop)}
          </PillLink>
          <LanguageSwitcher content={content} t={t} />
        </div>
      </nav>
    </div>,
    document.body,
  )
}

export default function LandingHeader({ menuOpen, onOpenMenu, onCloseMenu }) {
  const { content, t } = useLandingContent()
  const menuRef = useRef(null)
  const links = navLinks(content, t)

  useEffect(() => {
    if (!menuOpen) return
    const menu = menuRef.current
    if (!menu) return
    const previous = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const focusable = () =>
      Array.from(menu.querySelectorAll('a[href], button:not([disabled])'))
    focusable()[0]?.focus()

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseMenu()
        return
      }
      if (event.key !== 'Tab') return
      const nodes = focusable()
      if (nodes.length === 0) return
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus()
    }
  }, [menuOpen, onCloseMenu])

  return (
    <>
      <header
        data-anim="header"
        className="group sticky top-0 z-30 h-16 border-b border-login-warm-chestnut/80 bg-login-espresso/95 text-login-ivory-cream backdrop-blur-md transition-shadow duration-300 data-[compact=true]:bg-login-espresso/90 data-[compact=true]:shadow-lg data-[compact=true]:shadow-black/20"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-linear-to-r from-transparent via-login-accent/60 to-transparent"
        />
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-login-gutter-md px-login-gutter-lg md:px-login-page-margin">
          <Brand t={t} content={content} />

          <nav
            aria-label={t(content.header.navLabel)}
            className="hidden items-center gap-0.5 rounded-login-full border border-login-warm-chestnut/50 bg-login-roasted-umber/35 p-1 lg:flex"
          >
            {links.map((link) => (
              <a key={link.to ?? link.href} href={link.to ?? link.href} className={NAV_CLASS}>
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-login-gutter-sm sm:gap-login-gutter-md">
            <div className="hidden sm:block">
              <LanguageSwitcher content={content} t={t} />
            </div>
            <PillLink
              to="/shop"
              arrow
              magnetic
              className="hidden !px-login-gutter-md !py-2 shadow-md shadow-black/10 lg:inline-flex lg:whitespace-nowrap"
            >
              {t(content.header.shop)}
            </PillLink>
            <button
              type="button"
              onClick={onOpenMenu}
              aria-expanded={menuOpen}
              aria-controls="landing-mobile-menu"
              aria-label={t(content.header.openMenu)}
              className="grid h-11 w-11 cursor-pointer place-items-center rounded-login-full border border-login-warm-chestnut/80 bg-login-roasted-umber/30 text-login-ivory-cream transition-colors duration-login-state-change ease-login-state-change hover:border-login-accent hover:bg-login-roasted-umber focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent lg:hidden"
            >
              <Menu size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <MobileMenu content={content} t={t} onClose={onCloseMenu} menuRef={menuRef} />
      )}
    </>
  )
}
