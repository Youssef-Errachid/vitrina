import { useContext, useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { ArrowLeft, Home, LayoutDashboard } from 'lucide-react'
import { LangContext } from '../store/langContext'
import StoreHeader from '../store/StoreHeader'
import { useAdminLang } from '../admin/adminLangContext'
import ArchIllustration from './ArchIllustration'
import useNotFoundMotion from './useNotFoundMotion'

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent focus-visible:ring-offset-2'

function previousEntryIsOnSite(location) {
  if (typeof window === 'undefined' || window.history.length <= 1) return false
  if (location.key && location.key !== 'default') return true
  if (!document.referrer) return false
  try {
    return new URL(document.referrer).origin === window.location.origin
  } catch {
    return false
  }
}

// variant: "page" (unknown store URL), "product" (missing/unpublished product),
// or "admin" (unknown /admin/* route, rendered inside AdminLayout).
export default function NotFound({ variant = 'page' }) {
  const isAdmin = variant === 'admin'
  const isProduct = variant === 'product'
  const rootRef = useRef(null)
  const titleRef = useRef(null)
  const navigate = useNavigate()
  const location = useLocation()
  const langContext = useContext(LangContext)
  const { lang: adminLang, t: adminT } = useAdminLang()
  const lang = isAdmin ? adminLang : (langContext?.lang ?? 'en')
  const t = isAdmin ? adminT : langContext.t
  const canGoBack = !isAdmin && previousEntryIsOnSite(location)

  useNotFoundMotion(rootRef, { variant, lang })

  // Keep the document metadata aligned with the 404 state while mounted.
  useEffect(() => {
    const previousTitle = document.title
    document.title = isAdmin ? adminT('adminNotFoundDocTitle') : '404 · Vitrina'

    const existing = document.head.querySelector('meta[name="robots"]')
    const previousContent = existing?.getAttribute('content')
    const meta = existing ?? document.createElement('meta')
    if (!existing) {
      meta.setAttribute('name', 'robots')
      document.head.appendChild(meta)
    }
    meta.setAttribute('content', 'noindex')

    return () => {
      document.title = previousTitle
      if (existing) {
        if (previousContent !== null) existing.setAttribute('content', previousContent)
        else existing.removeAttribute('content')
      } else {
        meta.remove()
      }
    }
  }, [isAdmin, adminT])

  // Move focus to the heading once on mount so assistive tech announces it.
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true })
  }, [])

  const copy = isAdmin
    ? {
        eyebrow: t('adminNotFoundEyebrow'),
        title: t('adminNotFoundTitle'),
        text: t('adminNotFoundText'),
      }
    : {
        eyebrow: t('error404'),
        title: t(isProduct ? 'notFoundTitleProduct' : 'notFoundTitlePage'),
        text: t(isProduct ? 'notFoundTextProduct' : 'notFoundTextPage'),
      }

  const heading = (
    <h1
      key={lang}
      ref={titleRef}
      id="not-found-title"
      data-nf="title"
      tabIndex={-1}
      className="max-w-lg font-login-headline text-login-headline-lg text-login-espresso focus:outline-none"
    >
      {copy.title}
    </h1>
  )

  const actions = (
    <div
      data-nf="actions"
      className={`flex w-full flex-col items-stretch gap-login-gutter-md pt-login-gutter-xs ${
        isAdmin
          ? 'sm:w-auto sm:items-center'
          : 'sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:justify-center'
      }`}
    >
      {isAdmin ? (
        <Link
          to="/admin/orders"
          data-nf="primary"
          data-magnetic
          className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-login-full bg-login-espresso px-6 py-2.5 font-login-label text-login-label-lg text-login-ivory-cream transition-colors duration-login-state-change ease-login-state-change hover:bg-login-primary-container focus-visible:ring-offset-login-surface-container sm:w-auto ${FOCUS_RING}`}
        >
          <LayoutDashboard size={16} aria-hidden="true" />
          <span>{t('adminNotFoundCta')}</span>
        </Link>
      ) : (
        <>
          <Link
            to="/"
            data-nf="primary"
            data-magnetic
            className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-login-full bg-login-espresso px-6 py-2.5 font-login-label text-login-label-lg text-login-ivory-cream transition-colors duration-login-state-change ease-login-state-change hover:bg-login-primary-container focus-visible:ring-offset-login-surface-container sm:w-auto ${FOCUS_RING}`}
          >
            <Home size={16} aria-hidden="true" />
            <span>{t('backHome')}</span>
          </Link>
          {canGoBack && (
            <button
              type="button"
              onClick={() => navigate(-1)}
              className={`inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-login-full px-4 py-2.5 font-login-label text-login-label-lg text-login-roasted-umber underline decoration-login-outline underline-offset-4 transition-colors duration-login-state-change ease-login-state-change hover:text-login-espresso focus-visible:ring-offset-login-surface-container sm:w-auto ${FOCUS_RING}`}
            >
              <ArrowLeft size={16} aria-hidden="true" className="rtl:-scale-x-100" />
              <span>{t('goBack')}</span>
            </button>
          )}
        </>
      )}
    </div>
  )

  if (isAdmin) {
    return (
      <section
        ref={rootRef}
        aria-labelledby="not-found-title"
        className="relative isolate flex min-h-[calc(100svh-10rem)] flex-col items-center justify-center overflow-hidden py-login-gutter-lg text-center font-login-body text-login-espresso antialiased"
      >
        <div
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(circle at center, var(--color-login-warm-sand) 0%, transparent 68%)',
          }}
          className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-login-full opacity-70 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="landing-grain pointer-events-none absolute inset-0 -z-10 opacity-[0.035] mix-blend-multiply"
        />

        <div
          data-nf="content"
          className="flex w-full max-w-md flex-col items-center gap-login-gutter-md"
        >
          <ArchIllustration variant="admin" />
          <p
            data-nf="eyebrow"
            className="font-login-mono text-login-mono-sm uppercase tracking-[0.18em] text-login-warm-chestnut"
          >
            {copy.eyebrow}
          </p>
          {heading}
          <p
            data-nf="text"
            className="max-w-sm font-login-body text-login-body-lg text-login-roasted-umber"
          >
            {copy.text}
          </p>
          {actions}
        </div>
      </section>
    )
  }

  return (
    <div
      ref={rootRef}
      className="flex min-h-[100svh] flex-col bg-login-surface-container font-login-body text-login-espresso antialiased"
    >
      <StoreHeader linkHome />

      <main className="relative isolate flex flex-1 items-center justify-center overflow-hidden px-login-gutter-lg py-login-section">
        <div
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(circle at center, var(--color-login-warm-sand) 0%, transparent 68%)',
          }}
          className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-login-full opacity-70 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="landing-grain pointer-events-none absolute inset-0 -z-10 opacity-[0.035] mix-blend-multiply"
        />

        <div
          data-nf="content"
          className="flex w-full max-w-xl flex-col items-center gap-login-gutter-md text-center"
        >
          <ArchIllustration variant={variant} />

          <p
            data-nf="eyebrow"
            className="font-login-mono text-login-mono-sm uppercase tracking-[0.18em] text-login-warm-chestnut"
          >
            {copy.eyebrow}
          </p>

          {heading}

          <p
            data-nf="text"
            className="max-w-md text-balance font-login-body text-login-body-lg text-login-roasted-umber"
          >
            {copy.text}
          </p>

          {actions}
        </div>
      </main>
    </div>
  )
}

export function PageNotFound() {
  return <NotFound variant="page" />
}

export function AdminNotFound() {
  return <NotFound variant="admin" />
}
